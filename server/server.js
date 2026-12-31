// Load environment variables based on NODE_ENV
const envFile = process.env.NODE_ENV === 'development' ? '.env.development' : '.env';
require('dotenv').config({ path: envFile });

// Global safety nets: a single bad input (e.g. a malformed PDF that makes an
// async parser reject outside our try/catch) must never take the whole server
// down mid-request — that surfaces to the browser as a bare "Failed to fetch".
// Log loudly and keep serving; a rejection is not a reason to kill every other
// in-flight request.
process.on('unhandledRejection', (reason) => {
  console.error('🛑 [unhandledRejection]', reason && reason.stack ? reason.stack : reason);
});
process.on('uncaughtException', (err) => {
  console.error('🛑 [uncaughtException]', err && err.stack ? err.stack : err);
});

const express = require('express');
const cors = require('cors');
const { MongoClient } = require('mongodb');
const passport = require('passport');
const path = require('path');
const fs = require('fs').promises;

// Settings Manager - Load first to control feature availability
const settings = require('./config/settingsManager');

// Security middleware imports
const { 
  configureSecurityHeaders, 
  generalRateLimit, 
  authRateLimit,
  securityLogger,
  requestSizeLimiter
} = require('./middleware/security');
const { sanitizeRequest } = require('./middleware/validation');

// Conditional middleware imports based on settings
let setCSRFToken, verifyCSRFToken, getCSRFToken, exemptCSRF;
if (settings.isMiddlewareEnabled('csrf')) {
  const csrfModule = require('./middleware/csrf');
  setCSRFToken = csrfModule.setCSRFToken;
  verifyCSRFToken = csrfModule.verifyCSRFToken;
  getCSRFToken = csrfModule.getCSRFToken;
  exemptCSRF = csrfModule.exemptCSRF;
}

const cookieParser = require('cookie-parser');

// Initialize Express app
const app = express();

// Fail-fast on missing secrets. Refuse to start without them so misconfigured
// deploys can't silently accept dangerous defaults.
if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET is not set');
  process.exit(1);
}
if (!process.env.MONGODB_URI) {
  console.error('FATAL: MONGODB_URI is not set');
  process.exit(1);
}
if (settings.isMiddlewareEnabled('csrf') && !process.env.CSRF_SECRET) {
  console.error('FATAL: CSRF_SECRET is not set (CSRF middleware enabled)');
  process.exit(1);
}

// Security Configuration
app.set('trust proxy', 1); // Trust first proxy for rate limiting

// Security Middleware (order matters!)
app.use(configureSecurityHeaders()); // Security headers
app.use(securityLogger); // Log suspicious activities
app.use(requestSizeLimiter('10mb')); // Limit request size

// CORS Configuration
// NOTE: CORS_ORIGINS (env) is comma-separated, no spaces. Includes the leads.*
// storefront host for the de-merge. nodemon must restart to reload .env changes.
const corsOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map((s) => s.trim())
  : [
      'http://localhost:3000',
      'http://localhost:3003',
      'http://localhost:3004',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3003',
      'http://127.0.0.1:3004',
      // Product B storefront host (de-merge) — dev + prod.
      'http://leads.localhost:3000',
      'http://leads.localhost:3003',
      'http://leads.localhost:3004',
      'https://www.nexa.mk',
      'https://nexa.mk',
      'https://leads.nexa.mk',
      'https://nexa-terminal-api-production-74cc.up.railway.app',
      'https://nexa-v1.vercel.app',
      'https://nexa-v1-git-main-martinboshkoskis-projects.vercel.app'
    ];

app.use(cors({
  origin: corsOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-CSRF-Token', 'X-XSRF-Token'],
  // Custom response headers the SPA reads after document generation
  // (share link + savings meter) — invisible cross-origin without this.
  exposedHeaders: ['X-Share-Token', 'X-Share-URL', 'X-Generation-Warnings', 'X-Market-Price']
}));

// Rate Limiting
app.use('/api/', generalRateLimit); // General API rate limiting
app.use('/api/auth/', authRateLimit); // Stricter rate limiting for auth

// Resend inbound email webhook — mounted BEFORE express.json because the
// Standard Webhooks signature is verified over the RAW request body. Public +
// token(signature)-secured; inert unless RESEND_INBOUND_ENABLED=true.
app.use('/api/public/inquiry/inbound', require('./routes/resendInbound'));

// Body parsing with security
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser()); // For CSRF token cookies

// Per-user request log (method/route/status/duration → user_events) for the
// admin activity timeline. No bodies; background polls de-duplicated.
app.use(require('./middleware/requestLog'));

// Input sanitization
app.use(sanitizeRequest); // Sanitize all incoming requests

// Subscription gate (late-bound): pulls SubscriptionService from app.locals at
// request time, so it can be mounted before the service is initialized. Returns
// HTTP 402 with SUBSCRIPTION_* code when a non-admin's status is not
// trial / active / grace.
const subscriptionGuard = require('./middleware/subscriptionGuard');

// Mount auto-documents routes BEFORE CSRF middleware (no CSRF for JWT-protected API)
app.use('/api/auto-documents', subscriptionGuard, require('./routes/autoDocuments'));

// Mint public share links for a document (Pro/lawyer only; auth + tier gate inside).
app.use('/api/document-links', require('./routes/documentShareLinks'));

// Contract Management System — „Договори" (Basic tool, not credit-metered)
app.use('/api/contracts', subscriptionGuard, require('./routes/contracts'));

// HR module — „Регистар на вработени" (Basic tool, not credit-metered)
app.use('/api/employees', subscriptionGuard, require('./routes/employees'));

// Продажна инка — „Sales Funnel" (Basic tool, not credit-metered)
app.use('/api/sales', subscriptionGuard, require('./routes/sales'));

// „Објави" — structured company posts (feed + one-pager „Актуелно")
app.use('/api/company-posts', subscriptionGuard, require('./routes/companyPosts'));

// Dashboard command-center summary (master-plan Phase 3)
app.use('/api/dashboard', subscriptionGuard, require('./routes/dashboard'));

// Feature terms acceptance (JWT-protected; before CSRF, cross-domain SPA)
app.use('/api/terms', require('./routes/terms'));

// Sourcing / RFQ — „Барање за понуди" (JWT + verified; before CSRF)
app.use('/api/sourcing', subscriptionGuard, require('./routes/sourcing'));

// Mount custom templates routes (JWT-protected API)
app.use('/api/custom-templates', subscriptionGuard, require('./routes/customTemplates'));

// Mount marketing documents routes (JWT-protected API)
app.use('/api/marketing-documents', subscriptionGuard, require('./routes/marketingDocuments'));

// Mount LHC (Legal Health Check) routes (JWT-protected API)
app.use('/api/lhc', subscriptionGuard, require('./routes/lhc'));

// Mount MHC (Marketing Health Check) routes (JWT-protected API)
app.use('/api/mhc', subscriptionGuard, require('./routes/mhc'));

// Mount CHC (Cyber Security Health Check) routes (JWT-protected API)
app.use('/api/chc', subscriptionGuard, require('./routes/chc'));

// Mount HHC (HR & Operational Health Check) routes (JWT-protected API)
app.use('/api/hhc', subscriptionGuard, require('./routes/hhc'));

// Outreach (admin: contact lists + daily drip). Mounted SYNCHRONOUSLY here so
// the route exists the instant the server listens; its controller is resolved
// late from app.locals (set in initializeServices). This avoids the 404 window
// that late-mounting caused on Railway cold starts / partial deploys.
app.use('/api/admin/outreach', require('./routes/outreach'));

// Mount Virtual Fair routes (JWT-protected API). No subscriptionGuard here:
// browsing is open to ALL authenticated users (incl. trial/suspended preview);
// posting is gated per-route by requireBoothPoster (active paid plans only).
app.use('/api/fair', require('./routes/fair'));

// Mount provider response routes BEFORE CSRF middleware (public API with token security)
app.use('/api/provider-response', require('./routes/providerResponse'));

// Mount public blog routes BEFORE CSRF middleware (public API for SEO)
app.use('/api/blog', require('./routes/blog'));

// Client activity beacons (page views, time spent, clicks) — JWT-Bearer, before CSRF
// so keepalive flushes on page exit never fail on a rotated CSRF cookie.
app.use('/api/activity', require('./routes/activity'));

// „Мои податоци" — the user's own export / erase of AI history + activity log (JWT-Bearer).
app.use('/api/my-data', require('./routes/myData'));

// Mount SEO routes BEFORE CSRF middleware (sitemap, robots.txt)
app.use('/api/seo', require('./routes/seo'));

// Public teaser screening — „Бесплатна проверка" acquisition funnel
// (no auth, no CSRF; general /api/ rate limit applies). Master-plan Phase 1.
app.use('/api/public/screening', require('./routes/publicScreening'));

// Public „Проверен работодавач" badge funnel + verify/asset endpoints (no auth;
// same public posture as screening, before CSRF).
app.use('/api/public/employer-badge', require('./routes/publicEmployerBadge'));
// Public tests „Кој бизнис да го отворам?" (/test-biznis) and „Како да работам?" (/test-rabota) — no auth, before CSRF.
app.use('/api/public/career-tests', require('./routes/publicCareerTests'));
// Public „Колку вреди мојот бизнис?" indicative valuation (/procenka-biznis; no auth, before CSRF, nothing stored).
app.use('/api/public/valuation', require('./routes/publicValuation'));
// Јавни алатки — anonymous funnel events for /alatki tools (no auth, before CSRF; step names only, no inputs, no IP).
app.use('/api/public/tool-events', require('./routes/publicToolEvents'));
// НБРМ middle rates for the дневници calculator (no auth, before CSRF; read-only, no inputs).
app.use('/api/public/exchange-rates', require('./routes/publicExchangeRates'));

// Public company profile (profiles are always public; no auth, read-only, before CSRF).
app.use('/api/public/profile', require('./routes/publicProfile'));
app.use('/api/public/services', require('./routes/publicServices'));
// Public „Понуда" — the client opens a quote link, accepts / declines / asks
// (token-secured, no auth, before CSRF).
app.use('/api/public/quote', require('./routes/publicQuote'));

// Public inquiry opt-out (visitor „remove me" link from auto-posted inquiries;
// token-secured, no auth, before CSRF).
app.use('/api/public/inquiry', require('./routes/publicInquiry'));

// Public „Проценка на карактер" respondent funnel — a candidate/employee answers
// the personality assessment via their link (no auth, before CSRF).
app.use('/api/public/character-assessment', require('./routes/publicCharacterAssessment'));

// Public „Интервјуа" respondent funnel — a candidate/employee answers an
// interview scan or exit interview via their link (no auth, before CSRF).
app.use('/api/public/interview', require('./routes/publicInterview'));

// Public shared-document generation — a stranger fills + generates a document from a
// Pro user's share link (stateless signed token, no auth, before CSRF). The owner's
// credits are charged; nothing is stored. See routes/documentShareLinks.js for minting.
app.use('/api/public/documents', require('./routes/publicDocuments'));

// Public click-tracking for cold-invite emails (no auth, no CSRF). The Redeem
// page pings this with the prospect id so we can measure invited → clicked.
app.get('/api/invite/click', async (req, res) => {
  try {
    const svc = req.app.locals.invitedProspectsService;
    if (svc && req.query.p) await svc.recordClick(req.query.p);
  } catch (_) { /* best-effort — never block the prospect */ }
  res.status(204).end();
});

// Mount shared documents routes BEFORE CSRF middleware (public + authenticated API)
// Route registration is deferred until after controller initialization
// See registerRoutes() function for actual mounting

// CSRF Protection setup (conditional)
if (settings.isMiddlewareEnabled('csrf') && setCSRFToken) {
  app.use(setCSRFToken); // Set CSRF tokens for all requests
}

app.use(passport.initialize());

// API Routes will be registered after passport strategies are configured
// See registerRoutes() function below

// Create uploads directories if they don't exist
async function createUploadDirs() {
  const dirs = [
    'public/uploads',
    'public/uploads/investments',
    'public/uploads/verification',
    'public/uploads/fair'
  ];
  
  for (const dir of dirs) {
    try {
      await fs.access(dir);
    } catch {
      await fs.mkdir(dir, { recursive: true });
    }
  }
}

// Serve static files
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
app.use(express.static(path.join(__dirname, 'public')));

// Simple health check endpoint (no DB required)
const SERVER_STARTED_AT = new Date().toISOString();
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV || 'development',
    // Which build is live — Railway injects these at deploy time, so this
    // answers "is commit X actually deployed?" without opening the dashboard.
    commit: process.env.RAILWAY_GIT_COMMIT_SHA || null,
    commitMessage: process.env.RAILWAY_GIT_COMMIT_MESSAGE || null,
    startedAt: SERVER_STARTED_AT
  });
});

// (Removed /api/debug/cors — it disclosed the allowed-origins config publicly.)

app.get('/', (req, res) => {
  res.status(200).json({ 
    message: 'Nexa Terminal API',
    status: 'Running',
    version: '1.0.0'
  });
});

// MongoDB Connection
let db;

// Database index cleanup function to fix authentication issues
async function fixDatabaseIndexes(database) {
  try {
    const collection = database.collection('users');
    
    // Step 1: Drop problematic indexes (keep only _id)
    const indexes = await collection.indexes();
    const indexesToDrop = indexes.filter(index => 
      index.name !== '_id_' && 
      (index.name.includes('email') || index.name.includes('username'))
    );
    
    for (const index of indexesToDrop) {
      try {
        await collection.dropIndex(index.name);
      } catch (error) {
        // Could not drop index
      }
    }
    
    // Step 2: DISABLED - Remove duplicate documents (this was deleting users)
    console.log('⚠️ Duplicate cleanup DISABLED to prevent user deletion');
    
    // COMMENTED OUT: Remove duplicate usernames (keep first)
    /*
    const duplicateUsernames = await collection.aggregate([
      { $group: { _id: "$username", ids: { $push: "$_id" }, count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } }
    ]).toArray();
    
    for (const duplicate of duplicateUsernames) {
      const idsToRemove = duplicate.ids.slice(1);
      await collection.deleteMany({ _id: { $in: idsToRemove } });
      console.log(`✅ Removed ${idsToRemove.length} duplicate username(s): ${duplicate._id}`);
    }
    
    // Remove duplicate emails (keep first)
    const duplicateEmails = await collection.aggregate([
      { $match: { email: { $ne: null, $ne: "" } } },
      { $group: { _id: "$email", ids: { $push: "$_id" }, count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } }
    ]).toArray();
    
    for (const duplicate of duplicateEmails) {
      const idsToRemove = duplicate.ids.slice(1);
      await collection.deleteMany({ _id: { $in: idsToRemove } });
      console.log(`✅ Removed ${idsToRemove.length} duplicate email(s): ${duplicate._id}`);
    }
    */
    
    // Step 3: Create proper sparse unique indexes
    try {
      await collection.createIndex(
        { email: 1 }, 
        { unique: true, sparse: true, name: 'email_unique_sparse' }
      );
    } catch (error) {
      // Email index creation failed
    }
    
    try {
      await collection.createIndex(
        { username: 1 },
        { unique: true, sparse: true, name: 'username_unique_sparse' }
      );
    } catch (error) {
      // Username index creation failed
    }

    try {
      await collection.createIndex(
        { companyCode: 1 },
        { unique: true, sparse: true, name: 'companyCode_unique_sparse' }
      );
    } catch (error) {
      // companyCode index creation failed
    }

  } catch (error) {
    console.error('❌ Database index fix failed:', error.message);
    // Don't exit - continue with normal startup
  }
}

// Service initialization function
// Each init step is isolated so a failure in one (e.g. Qdrant unreachable
// for the chatbot) does NOT prevent later, unrelated services (credits,
// document gen) from initializing.
async function initializeServices(database) {
  const activityLogger = require('./middleware/activityLogger');

  // --- Core services (synchronous, cannot fail) ---
  const UserService = require('./services/userService');
  const InvestmentService = require('./services/investmentService');
  const UserAnalyticsService = require('./services/userAnalyticsService');

  const userService = new UserService(database);
  new InvestmentService(database);
  new UserAnalyticsService(database);
  app.locals.userService = userService;
  // Email singleton on app.locals so controllers reading req.app.locals.emailService
  // (blog submissions, inquiries, topics, sourcing) actually have a sender.
  app.locals.emailService = require('./services/emailService');

  // Email verification (6-digit code) — used by /api/auth/register +
  // /api/auth/verify-email + /api/auth/resend-verification.
  try {
    const EmailVerificationService = require('./services/emailVerificationService');
    const emailService = require('./services/emailService');
    const evs = new EmailVerificationService(database, emailService);
    await evs.ensureIndexes();
    app.locals.emailVerificationService = evs;
    console.log('✅ Email verification service ready');
  } catch (e) {
    console.error('Email verification service init failed:', e.message);
  }

  // Platform-owner self-heal: ensure Martin's account is always role=admin.
  // See server/services/platformOwnerService.js for the whitelist.
  try {
    const { ensurePlatformOwners } = require('./services/platformOwnerService');
    await ensurePlatformOwners(database);
  } catch (e) {
    console.error('ensurePlatformOwners failed:', e.message);
  }

  // --- Contract Management System (master-plan Phase 2 / cms-v1-plan.md) ---
  try {
    const ContractService = require('./services/contractService');
    const ContractReminderService = require('./services/contractReminderService');
    const ContractReminderScheduler = require('./services/contractReminderScheduler');

    const contractService = new ContractService(database);
    await contractService.ensureIndexes();
    app.locals.contractService = contractService;

    const contractReminderService = new ContractReminderService(
      database, contractService, require('./services/emailService')
    );
    app.locals.contractReminderService = contractReminderService;

    const contractReminderScheduler = new ContractReminderScheduler(contractReminderService);
    contractReminderScheduler.start();
    app.locals.contractReminderScheduler = contractReminderScheduler;
    console.log('✅ Contract Management System ready');
  } catch (e) {
    console.error('Contract Management System init failed:', e.message);
  }

  // --- Продажна инка (Sales Funnel) ---
  try {
    const SalesDealsService = require('./services/salesDealsService');
    const salesDealsService = new SalesDealsService(database);
    await salesDealsService.ensureIndexes();
    app.locals.salesDealsService = salesDealsService;
    const SalesQuotesService = require('./services/salesQuotesService');
    const salesQuotesService = new SalesQuotesService(database);
    await salesQuotesService.ensureIndexes();
    app.locals.salesQuotesService = salesQuotesService;
    const CompanyPostsService = require('./services/companyPostsService');
    const companyPostsService = new CompanyPostsService(database);
    await companyPostsService.ensureIndexes();
    app.locals.companyPostsService = companyPostsService;
    console.log('✅ Sales Funnel + quotes ready');
  } catch (e) {
    console.error('Sales Funnel init failed:', e.message);
  }

  // --- HR module (Регистар на вработени + годишен одмор + потсетници) ---
  try {
    const EmployeeService = require('./services/employeeService');
    const HrReminderService = require('./services/hrReminderService');
    const HrReminderScheduler = require('./services/hrReminderScheduler');

    const employeeService = new EmployeeService(database);
    await employeeService.ensureIndexes();
    app.locals.employeeService = employeeService;

    const hrReminderService = new HrReminderService(database, require('./services/emailService'));
    app.locals.hrReminderService = hrReminderService;

    const hrReminderScheduler = new HrReminderScheduler(hrReminderService);
    hrReminderScheduler.start();
    app.locals.hrReminderScheduler = hrReminderScheduler;
    console.log('✅ HR module ready (вработени + потсетници)');
  } catch (e) {
    console.error('HR module init failed:', e.message);
  }

  // --- Weekly lead digest (Monday) — teaser of active Inquiry Board leads to
  // active Pro lawyers. The only outbound email to Pro under the free-Basic /
  // invite-only-Pro model (billing reminders are disabled). ---
  try {
    const LeadDigestService = require('./services/leadDigestService');
    const LeadDigestScheduler = require('./services/leadDigestScheduler');

    const leadDigestService = new LeadDigestService(database, require('./services/emailService'));
    app.locals.leadDigestService = leadDigestService;

    const leadDigestScheduler = new LeadDigestScheduler(leadDigestService);
    leadDigestScheduler.start();
    app.locals.leadDigestScheduler = leadDigestScheduler;
    console.log('✅ Lead digest ready (неделен преглед на лиди, понеделник 09:00)');
  } catch (e) {
    console.error('Lead digest init failed:', e.message);
  }

  // --- Cases module (Предмети — управување со предмети + потсетници за рокови) ---
  try {
    const CasesService = require('./services/casesService');
    const CaseReminderService = require('./services/caseReminderService');
    const CaseReminderScheduler = require('./services/caseReminderScheduler');

    // Touch indexes once at boot (list/getPublic also ensure lazily).
    await new CasesService(database)._ensureIndexes();

    const caseReminderService = new CaseReminderService(database, require('./services/emailService'));
    app.locals.caseReminderService = caseReminderService;

    const caseReminderScheduler = new CaseReminderScheduler(caseReminderService);
    caseReminderScheduler.start();
    app.locals.caseReminderScheduler = caseReminderScheduler;
    console.log('✅ Cases module ready (предмети + потсетници за рокови)');
  } catch (e) {
    console.error('Cases module init failed:', e.message);
  }

  // --- Регистар на набавки (procurement register + renewal reminders) ---
  try {
    await require('./controllers/procurementRegisterController').ensureIndexes(database);

    const ProcurementReminderService = require('./services/procurementReminderService');
    const ProcurementReminderScheduler = require('./services/procurementReminderScheduler');
    const procurementReminderService = new ProcurementReminderService(database, require('./services/emailService'));
    app.locals.procurementReminderService = procurementReminderService;

    const procurementReminderScheduler = new ProcurementReminderScheduler(procurementReminderService);
    procurementReminderScheduler.start();
    app.locals.procurementReminderScheduler = procurementReminderScheduler;
    console.log('✅ Регистар на набавки ready (регистар + потсетници за обнова)');
  } catch (e) {
    console.error('Регистар на набавки init failed:', e.message);
  }

  // --- Credit System (initialized FIRST after userService because it
  //     is a core dependency for almost every premium route) ---
  try {
    console.log('💳 Initializing Credit System...');
    const CreditService = require('./services/creditService');
    const ReferralService = require('./services/referralService');
    const CreditScheduler = require('./services/creditScheduler');
    const emailService = require('./services/emailService');

    const creditService = new CreditService(database, userService);
    app.locals.creditService = creditService;

    const referralService = new ReferralService(database, userService, creditService);
    app.locals.referralService = referralService;

    const creditScheduler = new CreditScheduler(creditService, referralService, emailService);
    app.locals.creditScheduler = creditScheduler;

    // Best-effort: catch up any missed resets. Failures here must not
    // unset app.locals.creditService — log and continue.
    creditService.checkAndPerformMissedResets()
      .then(count => count > 0 && console.log(`💳 Backfilled ${count} missed credit resets`))
      .catch(err => console.error('⚠️  checkAndPerformMissedResets failed (continuing):', err.message));

    creditScheduler.startAll();
    console.log('✅ Credit System initialized');
  } catch (error) {
    console.error('❌ Credit System init FAILED:', error.message);
    console.error(error.stack);
  }

  // --- Subscription System (Admin-user plan machinery) ---
  //     Always instantiates the service (so role/status reads work even
  //     when the feature flag is off). Routes + cron only when the flag
  //     `adminUserPlan` is on.
  try {
    const SubscriptionService = require('./services/subscriptionService');
    const subscriptionService = new SubscriptionService(database);
    app.locals.subscriptionService = subscriptionService;
    await subscriptionService.ensureIndexes();

    // ROUTES ALWAYS MOUNT — feature flags only kill the daily cron.
    // (Previously the routes were gated behind flags, which caused 404s when
    // the flags weren't toggled. Killing that footgun.)
    const SubscriptionController = require('./controllers/subscriptionController');
    const SubscriptionScheduler  = require('./services/subscriptionScheduler');
    const subscriptionRoutes     = require('./routes/subscriptions');
    const emailService           = require('./services/emailService');
    const auditLoggingService    = (() => {
      try { return require('./services/auditLoggingService'); } catch { return null; }
    })();

    // Pro-invoice service (used by both subscription controller and admin UI).
    const ProInvoicesService     = require('./services/proInvoicesService');
    const ProInvoicesController  = require('./controllers/proInvoicesController');
    const proInvoicesRoutes      = require('./routes/proInvoices');
    const proInvoicesService     = new ProInvoicesService(database);
    await proInvoicesService.ensureIndexes();
    const proInvoicesController  = new ProInvoicesController({ proInvoicesService });
    app.locals.proInvoicesService = proInvoicesService;

    // Promo / sales codes (free Pro activation triggered by the user).
    const PromoCodeService = require('./services/promoCodeService');
    const promoCodeService = new PromoCodeService(database);
    await promoCodeService.ensureIndexes();
    app.locals.promoCodeService = promoCodeService;

    // Cold-contact ledger: every prospect we email a promo invite to (dedup source).
    const InvitedProspectsService = require('./services/invitedProspectsService');
    const invitedProspectsService = new InvitedProspectsService(database);
    await invitedProspectsService.ensureIndexes();
    app.locals.invitedProspectsService = invitedProspectsService;

    // Saved cold-email copy variants for the admin Send-invite modal.
    const ColdEmailTemplateService = require('./services/coldEmailTemplateService');
    const coldEmailTemplateService = new ColdEmailTemplateService(database);
    await coldEmailTemplateService.ensureIndexes();
    app.locals.coldEmailTemplateService = coldEmailTemplateService;

    const subscriptionController = new SubscriptionController({
      subscriptionService, emailService, auditLoggingService, proInvoicesService, promoCodeService,
      invitedProspectsService, coldEmailTemplateService
    });

    app.use('/api/subscription',        subscriptionRoutes.userRoutes(subscriptionController));
    app.use('/api/admin/subscriptions', subscriptionRoutes.adminRoutes(subscriptionController));
    console.log('✅ /api/subscription + /api/admin/subscriptions mounted');

    // Outreach: contact lists (audiences) + daily drip sender. Reuses the promo
    // code / ledger / cold-email-copy / email services above. Ships PAUSED — the
    // scheduler fires daily but no-ops until an admin configures buckets and
    // flips the toggle on (see config/dripConfig.js + outreach_drip_settings).
    try {
      const ContactListService = require('./services/contactListService');
      const DripSettingsService = require('./services/dripSettingsService');
      const DripSendService = require('./services/dripSendService');
      const DripScheduler = require('./services/dripScheduler');
      const OutreachController = require('./controllers/outreachController');

      const contactListService = new ContactListService(database);
      await contactListService.ensureIndexes();
      const dripSettingsService = new DripSettingsService(database);
      await dripSettingsService.ensureIndexes();
      app.locals.contactListService = contactListService;
      app.locals.dripSettingsService = dripSettingsService;

      const dripSendService = new DripSendService({
        contactListService, dripSettingsService, invitedProspectsService,
        coldEmailTemplateService, promoCodeService, emailService,
      });
      const dripScheduler = new DripScheduler(dripSendService);
      dripScheduler.start();
      app.locals.dripScheduler = dripScheduler;

      // The router is already mounted synchronously above; just expose the
      // controller for it to resolve per request.
      app.locals.outreachController = new OutreachController({
        contactListService, dripSettingsService, dripScheduler,
      });
      console.log('✅ outreach controller ready (drip scheduler started)');
    } catch (e) {
      console.error('⚠️  Outreach/drip init failed:', e.message);
    }

    // Trial → paid reminders DISABLED under the free-Basic / invite-only-Pro
    // model: Basic is free-forever and the Pro pilot ends in a manual lock (no
    // auto-charge), so no proforma / subscription-offer emails are sent to
    // anyone. The service + scheduler are left in the tree (unwired) so this is
    // reversible when paid plans return — see client/src/config/billing.js.
    // The only outbound email to Pro lawyers is the weekly lead digest below.
    if (false) try {
      const TrialReminderService   = require('./services/trialReminderService');
      const TrialReminderScheduler = require('./services/trialReminderScheduler');
      const trialReminderService   = new TrialReminderService(database, emailService);
      const trialReminderScheduler = new TrialReminderScheduler(trialReminderService);
      trialReminderScheduler.start();
      app.locals.trialReminderService   = trialReminderService;
      app.locals.trialReminderScheduler = trialReminderScheduler;
      console.log('✅ Trial reminder scheduler initialized');
    } catch (e) {
      console.error('⚠️  Trial reminder scheduler init failed:', e.message);
    }

    // Off-site backup (Phase 2): weekly cron → zip all collections → Google Drive
    // → prune → email notice. Inert unless BACKUP_SCHEDULE_ENABLED=true and Drive
    // is configured (see config/backupConfig.js).
    try {
      const BackupScheduler = require('./services/backupScheduler');
      const backupScheduler = new BackupScheduler(emailService).setDb(database);
      backupScheduler.start();
      app.locals.backupScheduler = backupScheduler;
      console.log('✅ Backup scheduler initialized');
    } catch (e) {
      console.error('⚠️  Backup scheduler init failed:', e.message);
    }

    // Inquiry email ingestion is push-based (Resend inbound webhook) — no cron.
    // See routes/resendInbound.js (mounted before express.json) and
    // services/inquiryIngestService.js. Inert unless RESEND_INBOUND_ENABLED=true.

    app.use('/api/pro-invoices',       proInvoicesRoutes.userRoutes(proInvoicesController));
    app.use('/api/admin/pro-invoices', proInvoicesRoutes.adminRoutes(proInvoicesController));
    console.log('✅ /api/pro-invoices + /api/admin/pro-invoices mounted');

    // Invoices (Сметководство) — user reads own, admin (Martin) does CRUD.
    const InvoicesService    = require('./services/invoicesService');
    const InvoicesController = require('./controllers/invoicesController');
    const invoicesRoutes     = require('./routes/invoices');
    const invoicesService    = new InvoicesService(database);
    await invoicesService.ensureIndexes();
    const invoicesController = new InvoicesController({ invoicesService });
    app.use('/api/invoices',       invoicesRoutes.userRoutes(invoicesController));
    app.use('/api/admin/invoices', invoicesRoutes.adminRoutes(invoicesController));
    console.log('✅ /api/invoices + /api/admin/invoices mounted');

    // Leads pipeline — always mount.
    const LeadsService        = require('./services/leadsService');
    const LeadsController     = require('./controllers/leadsController');
    const LeadRoutingService  = require('./services/leadRoutingService');
    const buildLeadRoutes     = require('./routes/leads');

    const leadsService = new LeadsService(database);
    await leadsService.ensureIndexes();
    app.locals.leadsService = leadsService;

    const leadRoutingService = new LeadRoutingService({
      leadsService, usersCollection: database.collection('users'),
      emailService, io: app.locals.io
    });
    app.locals.leadRoutingService = leadRoutingService;

    const leadsController = new LeadsController({
      leadsService, usersCollection: database.collection('users'),
      io: app.locals.io, emailService, leadRoutingService
    });
    app.locals.leadsController = leadsController;

    app.use('/api/leads',            buildLeadRoutes.publicRoutes(leadsController));
    app.use('/api/admin/leads',      buildLeadRoutes.adminRoutes(leadsController));
    app.use('/api/admin-user/leads', subscriptionGuard, buildLeadRoutes.adminUserRoutes(leadsController));
    console.log('✅ /api/leads + /api/admin/leads + /api/admin-user/leads mounted');

    // Sub-seat (team) management — always mount.
    const SubSeatService = require('./services/subSeatService');
    const AdminUserController = require('./controllers/adminUserController');
    const buildAdminUserRoutes = require('./routes/adminUser');

    const subSeatService = new SubSeatService(database);
    const adminUserController = new AdminUserController({
      subSeatService, emailService, auditLoggingService,
      leadsService: app.locals.leadsService || null,
      usersCollection: database.collection('users')
    });
    app.locals.subSeatService = subSeatService;
    app.use('/api/admin-user', subscriptionGuard, buildAdminUserRoutes(adminUserController));
    console.log('✅ /api/admin-user mounted (team + dashboard)');

    // Daily stale-leads cron — only when leadRouting flag is on.
    if (settings.isFeatureEnabled('leadRouting')) {
      try {
        const cron = require('node-cron');
        cron.schedule('15 2 * * *', async () => {
          try {
            const n = await leadRoutingService.markStaleLeads();
            if (n) console.log(`[leadRouting] marked ${n} stale leads`);
          } catch (e) { console.error('[leadRouting] stale-cron failed:', e.message); }
        });
        console.log('⏰ Stale-leads cron started');
      } catch (e) { /* node-cron missing — non-critical */ }
    }

    // Subscription daily cron — only when adminUserPlan flag is on.
    if (settings.isFeatureEnabled('adminUserPlan')) {
      const subscriptionScheduler = new SubscriptionScheduler(subscriptionService, emailService);
      app.locals.subscriptionScheduler = subscriptionScheduler;
      subscriptionScheduler.startAll();
      console.log('⏰ Subscription scheduler started (trial reminders + suspension cron)');
    }

    console.log('✅ Admin-user / subscription / leads endpoints ready');
  } catch (error) {
    console.error('❌ Subscription System init FAILED:', error.message);
    console.error(error.stack);
  }

  // --- Marketplace (optional feature) ---
  if (settings.isFeatureEnabled('marketplace')) {
    try {
      console.log('🏪 Initializing marketplace database...');
      const { initializeMarketplaceDatabase } = require('./config/marketplaceIndexes');
      await initializeMarketplaceDatabase(database);
    } catch (error) {
      console.error('⚠️  Marketplace init failed (continuing):', error.message);
    }
  }

  // --- Virtual Fair (always on — standalone feature, not gated by marketplace) ---
  try {
    const { initializeFairDatabase } = require('./config/fairIndexes');
    await initializeFairDatabase(database);
  } catch (error) {
    console.error('⚠️  Virtual fair init failed (continuing):', error.message);
  }

  // --- AI Chatbot (optional feature, can fail if Qdrant/OpenAI down) ---
  if (settings.isFeatureEnabled('aiChatbot')) {
    try {
      console.log('🤖 Initializing AI Chatbot service...');
      const { initializeChatbotDatabase } = require('./config/chatbotIndexes');
      await initializeChatbotDatabase(database);

      const chatBotService = require('./chatbot/ChatBotService');
      await chatBotService.setDatabase(database);

      const ConversationService = require('./chatbot/services/ConversationService');
      const conversationService = new ConversationService(database);
      chatBotService.setConversationService(conversationService);

      app.locals.conversationService = conversationService;
      app.locals.chatBotService = chatBotService;
      console.log('✅ AI Chatbot with conversation history initialized');

      try {
        const marketingBotService = require('./chatbot/MarketingBotService');
        await marketingBotService.setDatabase(database);
        marketingBotService.setConversationService(conversationService);
        app.locals.marketingBotService = marketingBotService;
        console.log('✅ Marketing AI Chatbot initialized');
      } catch (mbErr) {
        console.error('⚠️  Marketing chatbot init failed (continuing):', mbErr.message);
      }
    } catch (error) {
      console.error('⚠️  AI Chatbot init failed (continuing):', error.message);
    }
  }

  // --- Shared Documents ---
  try {
    console.log('📄 Initializing Shared Documents Service...');
    const SharedDocumentsController = require('./controllers/sharedDocumentsController');
    const sharedDocumentsController = new SharedDocumentsController(database);
    await sharedDocumentsController.createIndexes();
    app.locals.sharedDocumentsController = sharedDocumentsController;
    console.log('✅ Shared Documents Service initialized');
  } catch (error) {
    console.error('⚠️  Shared Documents init failed (continuing):', error.message);
  }

  // --- Document Preview ---
  try {
    console.log('👁️  Initializing Document Preview Service...');
    const DocumentPreviewController = require('./controllers/documentPreviewController');
    app.locals.documentPreviewController = new DocumentPreviewController();
    console.log('✅ Document Preview Service initialized');
  } catch (error) {
    console.error('⚠️  Document Preview init failed (continuing):', error.message);
  }

  // --- Activity logger ---
  try {
    activityLogger.initialize(database);
    app.locals.activityLogger = activityLogger;
  } catch (error) {
    console.error('⚠️  Activity logger init failed (continuing):', error.message);
  }

  // --- Final status report ---
  console.log('📋 Service initialization status:');
  console.log('   - userService:', app.locals.userService ? '✅' : '❌');
  console.log('   - creditService:', app.locals.creditService ? '✅' : '❌');
  console.log('   - referralService:', app.locals.referralService ? '✅' : '❌');
  console.log('   - conversationService:', app.locals.conversationService ? '✅' : '❌');
  console.log('   - chatBotService:', app.locals.chatBotService ? '✅' : '❌');
  console.log('   - marketingBotService:', app.locals.marketingBotService ? '✅' : '❌');
}

async function connectToDatabase() {
  try {
    // Fail-fast: connection string must be set in env (validated at boot).
    const mongoUri = process.env.MONGODB_URI;
    // Debug log (hide password for security)
    const safeUri = mongoUri.replace(/:([^:@]+)@/, ':****@');
    
    const client = new MongoClient(mongoUri);
    await client.connect();
    db = client.db();
    app.locals.db = db;
    
    // Fix database indexes FIRST to resolve authentication issues
    await fixDatabaseIndexes(db);
    
    // Initialize all services and create indexes
    await initializeServices(db);
    
    return db;
  } catch (error) {
    console.error('MongoDB connection error:', error);
    
    // In development with nodemon, don't exit immediately - allow for fixes
    if (process.env.NODE_ENV === 'development' && process.env.npm_lifecycle_event === 'dev') {
      console.log('💡 Development mode: Server will wait for file changes instead of exiting');
      console.log('💡 Fix the MongoDB connection issue and save a file to restart');
      return null; // Return null instead of exiting
    } else {
      process.exit(1);
    }
  }
}

// API Routes (registered after passport config)
function registerRoutes() {
  // Social Media Preview Middleware - MUST be first to intercept crawler requests
  const { socialPreviewMiddleware } = require('./middleware/socialPreview');
  app.use(socialPreviewMiddleware(app.locals.db));

  // CSRF token endpoint (only if CSRF is enabled)
  if (settings.isMiddlewareEnabled('csrf') && getCSRFToken) {
    app.get('/api/csrf-token', getCSRFToken);
  }
  
  // Apply CSRF protection to all routes except exempted ones
  const csrfExemptRoutes = [
    '/csrf-token',              // CSRF token endpoint
    '/auth/register',           // User registration
    '/auth/verify-email',       // Email verification code (pre-auth, no cookie session)
    '/auth/resend-verification',// Resend verification code (pre-auth, no cookie session)
    '/auth/login',              // Email/password login
    '/auth/login-username',     // Username/password login
    '/auth/direct-login',       // Direct login for testing
    '/auth/validate',           // Token validation
    '/auth/create-admin',       // Admin creation
    '/auth/logout',             // User logout
    '/auth/choose-account-type', // Tier onboarding (JWT protected; header auth, not CSRF-exploitable)
    /^\/contact\/public$/,      // Allow public contact form
    /^\/uploads\//,             // Static file uploads
    '/users/company',           // Exempt company profile update
    '/users/profile',           // Exempt user profile update (mark complete)
    '/users/credentials',       // Exempt credentials update (JWT protected; header-based auth is not CSRF-exploitable)
    '/updates',                 // Updates feed (JWT protected; header auth, not CSRF-exploitable)
    /^\/updates\/.*$/,          // Admin updates CRUD (JWT protected)
    '/blogs',                   // Blog posts (JWT protected)
    /^\/blogs\/[^\/]+\/like$/,  // Like/unlike blog posts (JWT protected)
    /^\/blogs\/[^\/]+\/dislike$/, // Dislike/un-dislike blog posts (JWT protected)
    /^\/blogs\/[^\/]+$/,        // Update/delete/upload individual blog (JWT + admin protected)
    '/verification',            // Company verification (JWT protected)
    '/verification/status',     // Verification status (JWT protected)
    '/verification/upload',     // Document upload (JWT protected)
    '/verification/send-verification-email', // Send verification email (JWT protected)
    '/verification/resend-verification',    // Resend verification email (JWT protected)
    /^\/verification\/[^\/]+\/approve$/,    // Admin approve verification (JWT protected)
    /^\/verification\/[^\/]+\/reject$/,     // Admin reject verification (JWT protected)
    '/verification/pending',               // Get pending verifications (JWT protected)
    '/marketplace',                        // Marketplace endpoints (JWT protected)
    /^\/marketplace\/.*$/,                 // All marketplace sub-routes (JWT protected)
    /^\/courses\/.*$/,                     // All course routes (JWT protected)
    /^\/certificates\/.*$/,                // All certificate routes (JWT protected)
    '/chatbot',                            // AI Chatbot endpoints (JWT protected)
    /^\/chatbot\/.*$/,                     // All chatbot sub-routes (JWT protected)
    '/contract-analysis',                  // AI Contract Analysis (JWT protected)
    /^\/contract-analysis\/.*$/,           // All contract-analysis sub-routes (JWT protected)
    '/marketing-bot',                      // Marketing AI Chatbot endpoints (JWT protected)
    /^\/marketing-bot\/.*$/,               // All marketing-bot sub-routes (JWT protected)
    '/credits',                            // Credit system endpoints (JWT protected)
    /^\/credits\/.*$/,                     // All credit sub-routes (JWT protected)
    '/referrals',                          // Referral system endpoints (JWT protected)
    /^\/referrals\/.*$/,                   // All referral sub-routes (JWT protected)
    '/shared-documents/create',            // Create shareable link (JWT protected)
    '/shared-documents/my-documents',      // List user's shared documents (JWT protected)
    /^\/shared-documents\/[^\/]+\/revoke$/, // Revoke link (JWT protected)
    /^\/shared-documents\/[^\/]+$/,        // Get shared document metadata (PUBLIC)
    /^\/shared-documents\/[^\/]+\/download$/, // Download shared document (PUBLIC)
    /^\/shared-documents\/[^\/]+\/confirm$/,  // Confirm document (PUBLIC)
    /^\/shared-documents\/[^\/]+\/comment$/,  // Add comment (PUBLIC)
    /^\/document-preview\/[^\/]+$/,           // Generate document preview (PUBLIC)
    // Admin-user plan + subscription + lead pipeline (JWT protected, no CSRF needed)
    '/subscription',
    /^\/subscription\/.*$/,
    '/admin/subscriptions',
    /^\/admin\/subscriptions\/.*$/,
    '/invoices',
    /^\/invoices\/.*$/,
    '/admin/invoices',
    /^\/admin\/invoices\/.*$/,
    '/pro-invoices',
    /^\/pro-invoices\/.*$/,
    '/admin/pro-invoices',
    /^\/admin\/pro-invoices\/.*$/,
    '/admin/leads',
    /^\/admin\/leads\/.*$/,
    '/admin-user',
    /^\/admin-user\/.*$/,
    '/leads/inbound',
    '/auth/change-password',
    '/admin/all-users',
    /^\/admin\/all-users\/.*$/,
    // Nexa 3.0 — AI stance preferences
    '/ai/stance',
    /^\/ai\/stance\/.*$/,
    // AI Team — durable user memory (Layer 1)
    '/ai/memory',
    /^\/ai\/memory\/.*$/,
    // Nexa 3.0 — Blog submissions (member + admin queue)
    '/blogs/submissions',
    /^\/blogs\/submissions\/.*$/,
    '/admin/blogs/submissions',
    /^\/admin\/blogs\/submissions\/.*$/,
    // Nexa 3.0 — Newsletter banner slots (member booking + admin)
    '/newsletter-ads',
    /^\/newsletter-ads\/.*$/,
    '/admin/newsletter-ads',
    /^\/admin\/newsletter-ads\/.*$/,
    // Најди странски работници (JWT protected; header auth, not CSRF-exploitable)
    '/foreign-workers',
    /^\/foreign-workers\/.*$/,
    '/admin/foreign-workers',
    /^\/admin\/foreign-workers\/.*$/,
    // Nexa 3.0 — Inquiry Board (manual model)
    '/inquiries',
    /^\/inquiries\/.*$/,
    '/admin/inquiries',
    /^\/admin\/inquiries\/.*$/,
    '/my-claims',
    '/my-engagements',
    // Nexa 3.0 — Topics Q&A authoring (Type C)
    '/topics',
    /^\/topics\/.*$/,
    '/admin/topics',
    /^\/admin\/topics\/.*$/,
    // Pro client profiles (JWT-Bearer API)
    '/clients',
    /^\/clients\/.*$/,
    // Pro cases / Предмети (JWT-Bearer API) + public status page (unauthenticated)
    '/cases',
    /^\/cases\/.*$/,
    /^\/public\/cases\/.*$/,
    // Проценка на карактер — owner API (JWT-Bearer) + public respondent funnel
    '/character-assessments',
    /^\/character-assessments\/.*$/,
    /^\/public\/character-assessment\/.*$/,
    // Интервјуа — owner API (JWT-Bearer) + public respondent funnel
    '/hr-interviews',
    /^\/hr-interviews\/.*$/,
    /^\/public\/interview\/.*$/,
    // Регистар на набавки — owner API (JWT-Bearer)
    '/procurement',
    /^\/procurement\/.*$/,
    // „Ask a Pro" / Барања — AI→human handoff (JWT-Bearer; header auth, cross-domain SPA)
    '/pro-requests',
    /^\/pro-requests\/.*$/,
    // Notification bell — mark read / read-all (JWT-Bearer). Without this the PUTs
    // failed CSRF whenever a concurrent response rotated the csrfToken cookie, so
    // read state never persisted and notifications came back unread on next poll.
    /^\/notifications\/.*$/,
  ];

  // Apply CSRF exemptions only if CSRF is enabled
  if (settings.isMiddlewareEnabled('csrf') && exemptCSRF) {
    app.use('/api/', exemptCSRF(csrfExemptRoutes));
  }
  
  // Core authentication routes (always enabled)
  if (settings.isRouteEnabled('auth')) {
    app.use('/api/auth', require('./routes/auth'));
  }
  
  if (settings.isRouteEnabled('profile')) {
    app.use('/api/users', require('./routes/users'));
  }
  
  // Document automation routes (current focus)
  if (settings.isRouteEnabled('documents')) {
    app.use('/api/documents', require('./routes/documents'));
  }
  
  // Contact/verification routes
  if (settings.isRouteEnabled('contact')) {
    app.use('/api/contact', require('./routes/contact'));
  }
  
  if (settings.isRouteEnabled('verification')) {
    app.use('/api/verification', require('./routes/verification'));
  }

  // Marketplace routes
  if (settings.isRouteEnabled('marketplace')) {
    // Sub-seat guard runs first — sub_seat users (team members of an admin_user)
    // are blocked from the entire marketplace surface and the offer-request flow.
    // Guard is soft: if no JWT is attached yet, it passes through and the
    // route module's own authenticateJWT does its job.
    const subSeatGuard = (settings.isFeatureEnabled('subSeats'))
      ? require('./middleware/subSeatGuard')
      : (req, _res, next) => next();

    try {
      app.use('/api/marketplace', subSeatGuard, require('./routes/marketplace'));
    } catch (error) {
      console.log('⚠️  Marketplace routes not found - will be created in next phase');
    }

    // Offer Request routes (part of marketplace feature)
    try {
      const { router: offerRequestRouter, initializeController: initOfferRequestController } = require('./routes/offerRequests');
      initOfferRequestController(db);
      app.use('/api/offer-requests', subSeatGuard, offerRequestRouter);
      console.log('✅ Offer request routes loaded successfully');
    } catch (error) {
      console.log('⚠️  Offer request routes not found - marketplace feature incomplete');
      console.error('Offer request routes error:', error.message);
    }

    // Provider Interest routes (part of marketplace feature)
    try {
      const { router: providerInterestRouter, initializeController: initProviderInterestController } = require('./routes/providerInterest');
      initProviderInterestController(db);
      app.use('/api/provider-interest', providerInterestRouter);
    } catch (error) {
      console.log('⚠️  Provider interest routes not found - marketplace feature incomplete');
    }
  }

  // AI Chatbot routes
  if (settings.isRouteEnabled('chatbot')) {
    try {
      app.use('/api/chatbot', subscriptionGuard, require('./routes/chatbot'));
      console.log('✅ AI Chatbot routes loaded successfully');
    } catch (error) {
      console.log('⚠️  AI Chatbot routes not found - feature not available');
      console.error('Chatbot routes error:', error.message);
    }

    // Marketing AI Chatbot routes
    try {
      app.use('/api/marketing-bot', subscriptionGuard, require('./routes/marketing-bot'));
      console.log('✅ Marketing AI Chatbot routes loaded successfully');
    } catch (error) {
      console.log('⚠️  Marketing AI Chatbot routes not found');
      console.error('Marketing bot routes error:', error.message);
    }
  }

  // AI Contract Analysis routes
  if (settings.isRouteEnabled('contractAnalysis')) {
    try {
      const contractAnalysisService = require('./contractAnalysis/ContractAnalysisService');
      // Use app.locals.db — `database` is not in scope inside registerRoutes()
      contractAnalysisService.setDatabase(app.locals.db);
      app.use('/api/contract-analysis', subscriptionGuard, require('./routes/contractAnalysis'));
      console.log('✅ AI Contract Analysis routes loaded successfully');
    } catch (error) {
      console.log('⚠️  AI Contract Analysis routes not found - feature not available');
      console.error('Contract analysis routes error:', error.message);
    }
  }

  // Nexa 3.0 — AI Stance Preferences (no CSRF, JWT-protected)
  try {
    app.use('/api/ai/stance', subscriptionGuard, require('./routes/stance'));
    console.log('✅ AI Stance Preferences routes loaded successfully');
  } catch (error) {
    console.error('❌ Stance preferences routes error:', error.message);
  }

  // AI Team — durable user memory (no CSRF, JWT-protected)
  try {
    app.use('/api/ai/memory', subscriptionGuard, require('./routes/aiMemory'));
    console.log('✅ AI user-memory routes loaded successfully');
  } catch (error) {
    console.error('❌ AI user-memory routes error:', error.message);
  }

  // Nexa 3.0 — Blog Submissions (member workflow + admin queue)
  try {
    app.use('/api/blogs/submissions',       subscriptionGuard, require('./routes/blogSubmissions'));
    app.use('/api/admin/blogs/submissions', require('./routes/adminBlogSubmissions'));
    console.log('✅ Blog Submissions routes loaded successfully');
  } catch (error) {
    console.error('❌ Blog submissions routes error:', error.message);
  }

  // Nexa 3.0 — Newsletter banner slots (member booking + admin, flag-gated)
  if (settings.isFeatureEnabled('newsletterAds') || process.env.NEXA_FF_NEWSLETTER_ADS === 'true') {
    try {
      app.use('/api/newsletter-ads',       subscriptionGuard, require('./routes/newsletterAds'));
      app.use('/api/admin/newsletter-ads', require('./routes/adminNewsletterAds'));
      console.log('✅ Newsletter ad-slot routes loaded successfully');
    } catch (error) {
      console.error('❌ Newsletter ad-slot routes error:', error.message);
    }
  }

  // Nexa 3.0 — Inquiry Board (manual model — operator-curated, no auto-routing)
  try {
    const mine = require('./routes/inquiriesMine');
    app.use('/api/inquiries',        subscriptionGuard, require('./routes/inquiries'));
    app.use('/api/admin/inquiries',  require('./routes/adminInquiries'));
    app.use('/api/my-claims',        subscriptionGuard, mine.claims);
    app.use('/api/my-engagements',   subscriptionGuard, mine.engagements);
    console.log('✅ Inquiry Board routes loaded successfully');
  } catch (error) {
    console.error('❌ Inquiry Board routes error:', error.message);
  }

  // Најди странски работници — immigration.mk worker registrations, auto-ingested
  // via Resend inbound (services/foreignWorkerIngestService.js). Open to every
  // logged-in user (no subscription gate).
  try {
    const foreignWorkers = require('./routes/foreignWorkers');
    app.use('/api/foreign-workers', foreignWorkers);
    app.use('/api/admin/foreign-workers', foreignWorkers.admin);
    console.log('✅ Foreign workers routes loaded successfully');
  } catch (error) {
    console.error('❌ Foreign workers routes error:', error.message);
  }

  // Admin-only on-demand database backup ("fire up backup" -> downloads a .zip).
  try {
    app.use('/api/admin/backup', require('./routes/adminBackup'));
    console.log('✅ /api/admin/backup mounted');
  } catch (error) {
    console.error('❌ Backup route error:', error.message);
  }

  // Nexa 3.0 — Topics Q&A Authoring (Studio-only).
  // Mount the public-page reader FIRST so its sub-path wins over the
  // JWT-protected /api/topics router for /api/topics/pages/:slug.
  try {
    app.use('/api/topics/pages',   require('./routes/topicsPublic'));
    app.use('/api/topics',         subscriptionGuard, require('./routes/topics'));
    app.use('/api/admin/topics',   require('./routes/adminTopics'));
    console.log('✅ Topics Q&A routes loaded successfully');
  } catch (error) {
    console.error('❌ Topics Q&A routes error:', error.message);
  }

  // Pro Clients — saved client profiles for generating documents on their behalf.
  // Isolated mount: a failure here must not take down (or be mislabeled as) Topics.
  try {
    app.use('/api/clients',        subscriptionGuard, require('./routes/clients'));
    console.log('✅ /api/clients mounted');
  } catch (error) {
    console.error('❌ /api/clients route error:', error.message);
  }

  // Pro Cases (Предмети) — legal matter management + public client status pages.
  // Isolated mount so a failure here can't cascade to neighbouring Pro routes.
  try {
    app.use('/api/cases',        subscriptionGuard, require('./routes/cases'));
    app.use('/api/public/cases', require('./routes/publicCases'));
    console.log('✅ /api/cases + /api/public/cases mounted');
  } catch (error) {
    console.error('❌ /api/cases route error:', error.message);
  }

  // Pro Requests (Барања) — "Ask a Pro" bridge: AI handoff → admin approval →
  // assigned Pro ↔ requester thread. Serves Basic (create/own) + Pro (assigned)
  // + admin, so it sits behind subscriptionGuard like the chatbot.
  try {
    app.use('/api/pro-requests', subscriptionGuard, require('./routes/proRequests'));
    console.log('✅ /api/pro-requests mounted');
  } catch (error) {
    console.error('❌ /api/pro-requests route error:', error.message);
  }

  // „Проценка на карактер" — Nexa personality profile (owner side).
  // Behind subscriptionGuard: Basic + Pro owners with active access. The public
  // respondent funnel is mounted separately, before CSRF (see above).
  try {
    app.use('/api/character-assessments', subscriptionGuard, require('./routes/characterAssessments'));
    console.log('✅ /api/character-assessments mounted');
  } catch (error) {
    console.error('❌ /api/character-assessments route error:', error.message);
  }

  // „Интервјуа" — interview scan + exit interview (owner side). Behind
  // subscriptionGuard: Basic + Pro owners. Public respondent funnel is mounted
  // separately, before CSRF (see above).
  try {
    app.use('/api/hr-interviews', subscriptionGuard, require('./routes/hrInterviews'));
    console.log('✅ /api/hr-interviews mounted');
  } catch (error) {
    console.error('❌ /api/hr-interviews route error:', error.message);
  }

  // Регистар на набавки — procurement register (offers + renewal reminders).
  try {
    app.use('/api/procurement', subscriptionGuard, require('./routes/procurementRegister'));
    console.log('✅ /api/procurement mounted');
  } catch (error) {
    console.error('❌ /api/procurement route error:', error.message);
  }

  // Credit System routes (always enabled)
  try {
    app.use('/api/credits', require('./routes/credits'));
    app.use('/api/referrals', require('./routes/referrals'));
    console.log('✅ Credit and Referral routes loaded successfully');
  } catch (error) {
    console.error('❌ Credit routes error:', error.message);
  }

  // Shared Documents routes (always enabled)
  try {
    const initializeSharedDocumentsRoutes = require('./routes/sharedDocuments');
    const sharedDocumentsRouter = initializeSharedDocumentsRoutes(app.locals.sharedDocumentsController);
    app.use('/api/shared-documents', sharedDocumentsRouter);
    console.log('✅ Shared Documents routes loaded successfully');
  } catch (error) {
    console.error('❌ Shared Documents routes error:', error.message);
  }

  // Document Preview routes (public - always enabled)
  try {
    const initializeDocumentPreviewRoutes = require('./routes/documentPreview');
    const documentPreviewRouter = initializeDocumentPreviewRoutes(app.locals.documentPreviewController);
    app.use('/api/document-preview', documentPreviewRouter);
    console.log('✅ Document Preview routes loaded successfully');
  } catch (error) {
    console.error('❌ Document Preview routes error:', error.message);
  }

  // Conditional feature routes (disabled by default in current settings)
  if (settings.isRouteEnabled('blog')) {
    try {
      app.use('/api/blogs', require('./routes/blogs'));
    } catch (error) {
      // Blog routes file not found - skipping
    }
  }
  
  if (settings.isRouteEnabled('investments')) {
    try {
      app.use('/api/investments', require('./routes/investments'));
    } catch (error) {
      // Investment routes file not found - skipping
    }
  }
  
  // Terminal "Updates / Известувања" feed — admin-authored member notices on the
  // Dashboard. Replaces the old /api/social newsfeed (which only re-rendered blogs).
  try {
    app.use('/api/updates', require('./routes/updates'));
    console.log('✅ Updates feed routes loaded successfully');
    // „Мој профил" — optional company profile (identity layer of the network).
    app.use('/api/profile', require('./routes/profile'));
  } catch (error) {
    console.error('❌ Updates routes error:', error.message);
  }
  
  if (settings.isRouteEnabled('notifications')) {
    try {
      app.use('/api/notifications', require('./routes/notifications'));
    } catch (error) {
      // Notification routes file not found - skipping
    }
  }
  
  if (settings.isRouteEnabled('analytics')) {
    try {
      app.use('/api/analytics', require('./routes/analytics'));
    } catch (error) {
      // Analytics routes file not found - skipping
    }
  }
  
  // Courses routes (education feature) — gated like the other premium surfaces
  // so suspended / expired-trial users can't pull lessons or progress via API.
  try {
    app.use('/api/courses', subscriptionGuard, require('./routes/courses'));
    console.log('✅ Courses routes loaded successfully');
  } catch (error) {
    console.log('⚠️  Courses routes not found - education feature not available');
    console.error('Courses routes error:', error.message);
  }

  // Certificate routes (education feature)
  try {
    const { router: certificateRouter, initializeController: initCertificateController } = require('./routes/certificates');
    initCertificateController(db);
    app.use('/api/certificates', certificateRouter);
    console.log('✅ Certificate routes loaded successfully');
  } catch (error) {
    console.log('⚠️  Certificate routes not found - certificate feature not available');
    console.error('Certificate routes error:', error.message);
  }

  // Admin routes
  if (settings.isRouteEnabled('admin')) {
    try {
      const { router: adminRouter, initializeOfferRequestController, initializeAdminChatbotController } = require('./routes/admin');

      // Initialize admin offer request controller
      if (initializeOfferRequestController) {
        initializeOfferRequestController(db);
      }

      // Initialize admin chatbot controller (if chatbot feature is enabled)
      console.log('🔍 Checking admin chatbot controller initialization...');
      console.log('   initializeAdminChatbotController exists:', !!initializeAdminChatbotController);
      console.log('   app.locals.chatBotService exists:', !!app.locals.chatBotService);

      if (initializeAdminChatbotController && app.locals.chatBotService) {
        console.log('🤖 Initializing Admin Chatbot Controller...');
        initializeAdminChatbotController(
          db,
          app.locals.chatBotService.qdrantClient,
          app.locals.chatBotService
        );
      } else {
        console.log('⚠️ Skipping admin chatbot controller initialization');
        if (!initializeAdminChatbotController) console.log('   Reason: initializeAdminChatbotController not found');
        if (!app.locals.chatBotService) console.log('   Reason: chatBotService not available');
      }

      app.use('/api/admin', adminRouter);

      // Real-time admin routes
      const { router: realtimeAdminRouter } = require('./routes/realtimeAdmin');
      app.use('/api/realtime-admin', realtimeAdminRouter);
    } catch (error) {
      console.error('Admin routes error:', error);
      // Admin routes file not found - skipping
    }
  }
  
  // Error handling for multer file upload errors
  app.use((err, req, res, next) => {
    if (err.name === 'MulterError') {
      return res.status(400).json({
        message: err.message || 'File upload error'
      });
    }
    next(err);
  });

  // General error handling middleware. Log the full error server-side, but
  // never leak internal messages / stack traces to clients in production —
  // those reveal file paths, dependency internals and query structure.
  app.use((err, req, res, next) => {
    console.error(err.stack || err);
    const isDev = process.env.NODE_ENV !== 'production';
    res.status(err.status || 500).json({
      message: isDev ? (err.message || 'Something went wrong!') : 'Internal server error',
      ...(isDev && err.stack ? { stack: err.stack } : {})
    });
  });
}

// Initialize server function for Vercel serverless
async function initializeServer() {
  // Only initialize if not already done
  if (!app.locals.initialized) {
    await createUploadDirs();
    const database = await connectToDatabase();

    // Only proceed if database connection was successful
    if (database) {
      app.locals.database = database; // Store database connection
      require('./config/passport')(database); // Register passport strategies with db
      registerRoutes();
      app.locals.initialized = true;
    } else {
      console.log('❌ Server initialization failed - no database connection');
      return null;
    }
  }
  return app;
}

// Traditional server environment
async function startServer() {
  try {
    const PORT = process.env.PORT || 5002;
    const http = require('http');
    const { Server } = require('socket.io');

    const server = http.createServer(app);
    const io = new Server(server, {
      cors: {
        // Same allowlist as the REST layer so both storefront hosts can connect.
        origin: corsOrigins,
        methods: ["GET", "POST"]
      }
    });
    // Expose io to controllers via app.locals so the leads pipeline can
    // emit "lead:new" / "lead:assigned" to the admin dashboard.
    app.locals.io = io;

    // Start listening immediately so health checks pass during initialization
    server.listen(PORT, () => {
      console.log(`🚀 Server listening on port ${PORT} (initializing services...)`);
    });

    // Run full initialization after server is already listening
    await initializeServer();

    if (app.locals.initialized) {
      // Initialize real-time monitoring (requires database from initializeServer)
      const UserAnalyticsService = require('./services/userAnalyticsService');
      const RealtimeAdminController = require('./controllers/realtimeAdminController');
      const { setRealtimeController } = require('./routes/realtimeAdmin');

      const database = app.locals.database;
      if (database) {
        const userAnalyticsService = new UserAnalyticsService(database);
        const realtimeController = new RealtimeAdminController(io, userAnalyticsService);
        setRealtimeController(realtimeController);
      } else {
        console.warn('⚠️ Real-time monitoring disabled - no database connection');
      }

      console.log(`✅ Server fully initialized on port ${PORT}`);
    }
  } catch (error) {
    console.error('❌ Server startup error:', error);
  }
}

startServer();
module.exports = app;