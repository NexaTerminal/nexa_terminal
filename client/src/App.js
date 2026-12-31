import React, { useEffect } from 'react';
import { Routes, Route, useLocation, useNavigationType, Navigate } from 'react-router-dom';
import { trackPageView } from './utils/analytics';

// Public pages
import Login from './pages/website/Login';
import Home from './pages/website/Home';
import LeadsHome from './pages/website/LeadsHome';
import { getStorefront } from './lib/storefront';
import { UNDER_CONSTRUCTION } from './config/construction';
import UnderConstruction from './pages/website/UnderConstruction';
import Proverka from './pages/website/Proverka';
import EmployerBadgeCheck from './pages/website/EmployerBadgeCheck';
import CareerTest from './pages/website/careerTests/CareerTest';
import BusinessValuation from './pages/website/BusinessValuation';
import CareerShared from './pages/website/careerTests/CareerShared';
import CareerPlan from './pages/terminal/CareerPlan';
import BadgeVerify from './pages/website/BadgeVerify';
import PublicProfile from './pages/website/PublicProfile';
import ServicePage from './pages/website/ServicePage';
import NotFound from './pages/website/NotFound';
import MyProfile from './pages/terminal/MyProfile';
import CompanyProfile from './pages/terminal/CompanyProfile';
import BadgeClaim from './pages/terminal/BadgeClaim';
import MyBadge from './pages/terminal/MyBadge';
import CharacterAssessment from './pages/website/CharacterAssessment';
import CharacterAssessments from './pages/terminal/CharacterAssessments';
import InterviewForm from './pages/website/InterviewForm';
import Interviews from './pages/terminal/Interviews';
import ProcurementRegister from './pages/terminal/ProcurementRegister';
import PenaltyInterestCalculator from './pages/terminal/calculators/PenaltyInterestCalculator';
import ProfitTaxCalculator from './pages/terminal/calculators/ProfitTaxCalculator';
import PerDiemCalculator from './pages/terminal/calculators/PerDiemCalculator';
import SalaryCalculator from './pages/terminal/calculators/SalaryCalculator';
import ToolsHub from './pages/website/tools/ToolsHub';
import DocumentsIndex from './pages/website/tools/DocumentsIndex';
import PublicDocumentPreview from './pages/website/tools/PublicDocumentPreview';
import AiTeamPublic from './pages/website/tools/AiTeamPublic';
import ToolsGroupPage from './pages/website/tools/GroupPage';
import ToolPeekPage from './pages/website/tools/PeekPage';
import PublicToolsFunnel from './pages/terminal/admin/PublicToolsFunnel';
import Accountants from './pages/website/Accountants';
import ContactPublic from './pages/website/Contact';
import ForgotPassword from './pages/website/ForgotPassword';
import ResetPassword from './pages/website/ResetPassword';
import ProviderResponse from './pages/public/ProviderResponse';
import SharedDocument from './pages/public/SharedDocument';
import DocumentPreviewPage from './pages/public/DocumentPreviewPage';
import PublicDocumentPage from './pages/public/PublicDocumentPage';
import Blog from './pages/website/Blog';
import BlogPost from './pages/website/BlogPost';
import TopicLanding from './pages/website/tools/TopicLanding';
import PrivacyPolicy from './pages/website/PrivacyPolicy';
import TermsAndConditions from './pages/website/TermsAndConditions';

// Admin Pages
import EnhancedManageUsers from './pages/terminal/admin/EnhancedManageUsers';
import ManageSubscriptions from './pages/terminal/admin/ManageSubscriptions';
import AllUsers from './pages/terminal/admin/AllUsers';
import InvitedProspects from './pages/terminal/admin/InvitedProspects';
import ContactLists from './pages/terminal/admin/ContactLists';
import ProverkaFunnel from './pages/terminal/admin/ProverkaFunnel';
import Team from './pages/terminal/admin-user/Team';
import ProviderProfile from './pages/terminal/ProviderProfile';
import AdminUserDashboard from './pages/terminal/admin-user/Dashboard';
import LeadsInbox from './pages/terminal/admin-user/LeadsInbox';
import ChangePassword from './pages/terminal/ChangePassword';
import ManageLeads from './pages/terminal/admin/ManageLeads';
import ManageServiceProviders from './pages/terminal/admin/ManageServiceProviders';
import ManageOfferRequests from './pages/terminal/admin/ManageOfferRequests';
import ManageChatbot from './pages/terminal/admin/ManageChatbot';
import AddBlog from './pages/terminal/admin/AddBlog';
import ManageBlogs from './pages/terminal/admin/ManageBlogs';
import EditBlog from './pages/terminal/admin/EditBlog';
import ManageUpdates from './pages/terminal/admin/ManageUpdates';

// Nexa 3.0 stubs (prompts 05–06 wire the remaining real UX)
import MarketingHub from './pages/terminal/MarketingHub';
import NewsletterAdBookingsPage from './pages/terminal/admin/NewsletterAdBookings';
import LeadsPage from './pages/terminal/Leads';
import ForeignWorkers from './pages/terminal/ForeignWorkers';
import TopicsQAPage from './pages/terminal/TopicsQA';
import FairPage from './pages/terminal/Fair';
import SourcingRequestPage from './pages/terminal/SourcingRequest';
import FairBoothDetailPage from './pages/terminal/FairBoothDetail';
import FairModerationPage from './pages/terminal/admin/FairModeration';
import StancePreferencesPage from './pages/terminal/StancePreferences';
// AdminInquiriesPage from prompt 02 stub replaced by the real page in prompt 05.
// AdminTopicsWorklistPage from prompt 02 stub replaced by the real page in prompt 06.

// Nexa 3.0 · 04 — blog submission workflow
import SubmitBlogPage from './pages/terminal/SubmitBlog';
import MyBlogSubmissionsPage from './pages/terminal/MyBlogSubmissions';
import MyPublishedBlogsPage from './pages/terminal/MyPublishedBlogs';
import PendingBlogSubmissionsPage from './pages/terminal/admin/PendingBlogSubmissions';

// Nexa 3.0 · 05 — inquiry board (manual model)
import AdminInquiriesPage   from './pages/terminal/admin/AdminInquiries';
import AdminInquiryNewPage  from './pages/terminal/admin/AdminInquiryNew';
import AdminInquiryDetailPage from './pages/terminal/admin/AdminInquiryDetail';

// Nexa 3.0 · 06 — Topics Q&A authoring (Studio-only)
import AnswerTopicPage                  from './pages/terminal/AnswerTopic';
import AdminTopicsWorklistPage          from './pages/terminal/admin/AdminTopicsWorklist';
import AdminTopicsWorklistNewPage       from './pages/terminal/admin/AdminTopicsWorklistNew';
import AdminTopicsWorklistEditPage      from './pages/terminal/admin/AdminTopicsWorklistEdit';
import AdminTopicsSubmissionsPage       from './pages/terminal/admin/AdminTopicsSubmissions';
import AdminTopicsSubmissionDetailPage  from './pages/terminal/admin/AdminTopicsSubmissionDetail';

// Terminal Pages
import Dashboard from './pages/terminal/Dashboard';
import DocumentGen from './pages/terminal/DocumentGen';
import Contracts from './pages/terminal/contracts/Contracts';
import SalesFunnel from './pages/terminal/sales/SalesFunnel';
import Quotes from './pages/terminal/sales/Quotes';
import QuoteEditor from './pages/terminal/sales/QuoteEditor';
import PublicQuote from './pages/public/PublicQuote';
import Posts from './pages/terminal/posts/Posts';
import ContractDetail from './pages/terminal/contracts/ContractDetail';
import ContractForm from './pages/terminal/contracts/ContractForm';
import Employees from './pages/terminal/employees/Employees';
import EmployeeDetail from './pages/terminal/employees/EmployeeDetail';
import EmployeeForm from './pages/terminal/employees/EmployeeForm';
import Cases from './pages/terminal/cases/Cases';
import CaseForm from './pages/terminal/cases/CaseForm';
import CaseDetail from './pages/terminal/cases/CaseDetail';
import CaseStatus from './pages/public/CaseStatus';
import DocumentGeneratorPage from './pages/DocumentGeneratorPage';
import DocumentTemplateGenerator from './pages/terminal/documents/DocumentTemplateGenerator';
import LegalScreening from './pages/terminal/LegalScreening';
import EmploymentPart1Questionnaire from './pages/terminal/lhc/EmploymentPart1Questionnaire';
import EmploymentPart1Report from './pages/terminal/lhc/EmploymentPart1Report';
import EmploymentPart2Questionnaire from './pages/terminal/lhc/EmploymentPart2Questionnaire';
import EmploymentPart2Report from './pages/terminal/lhc/EmploymentPart2Report';
import EmploymentPart3Questionnaire from './pages/terminal/lhc/EmploymentPart3Questionnaire';
import EmploymentPart3Report from './pages/terminal/lhc/EmploymentPart3Report';
import EmploymentPart4Questionnaire from './pages/terminal/lhc/EmploymentPart4Questionnaire';
import EmploymentPart4Report from './pages/terminal/lhc/EmploymentPart4Report';
import HealthAndSafetyQuestionnaire from './pages/terminal/lhc/HealthAndSafetyQuestionnaire';
import HealthAndSafetyReport from './pages/terminal/lhc/HealthAndSafetyReport';
import GDPRQuestionnaire from './pages/terminal/lhc/GDPRQuestionnaire';
import GDPRReport from './pages/terminal/lhc/GDPRReport';
import ArchivesQuestionnaire from './pages/terminal/lhc/ArchivesQuestionnaire';
import ArchivesReport from './pages/terminal/lhc/ArchivesReport';
import ProtectionRescueQuestionnaire from './pages/terminal/lhc/ProtectionRescueQuestionnaire';
import ProtectionRescueReport from './pages/terminal/lhc/ProtectionRescueReport';
import WasteManagementQuestionnaire from './pages/terminal/lhc/WasteManagementQuestionnaire';
import WasteManagementReport from './pages/terminal/lhc/WasteManagementReport';
import TaxProfitQuestionnaire from './pages/terminal/lhc/TaxProfitQuestionnaire';
import TaxProfitReport from './pages/terminal/lhc/TaxProfitReport';
import TaxVatQuestionnaire from './pages/terminal/lhc/TaxVatQuestionnaire';
import TaxVatReport from './pages/terminal/lhc/TaxVatReport';
import TaxPayrollQuestionnaire from './pages/terminal/lhc/TaxPayrollQuestionnaire';
import TaxPayrollReport from './pages/terminal/lhc/TaxPayrollReport';
import TaxGeneralQuestionnaire from './pages/terminal/lhc/TaxGeneralQuestionnaire';
import TaxGeneralReport from './pages/terminal/lhc/TaxGeneralReport';
import AdminProInvoices from './pages/terminal/admin/AdminProInvoices';
import GeneralQuestionnaire from './pages/terminal/lhc/GeneralQuestionnaire';
import GeneralReport from './pages/terminal/lhc/GeneralReport';
import MarketingQuestionnaire from './pages/terminal/mhc/MarketingQuestionnaire';
import MarketingReport from './pages/terminal/mhc/MarketingReport';
import CyberQuestionnaire from './pages/terminal/chc/CyberQuestionnaire';
import CyberReport from './pages/terminal/chc/CyberReport';
import HRQuestionnaire from './pages/terminal/hhc/HRQuestionnaire';
import HRReport from './pages/terminal/hhc/HRReport';
import Contact from './pages/terminal/Contact';
import Disclaimer from './pages/terminal/Disclaimer';
import TerminalPrivacyPolicy from './pages/terminal/PrivacyPolicy';
import MyData from './pages/terminal/MyData';
import TerminalTermsAndConditions from './pages/terminal/TermsAndConditions';
// EditProfile (/terminal/profile) removed — account settings live in the
// Header profile dropdown (Профил / Сметка / Сметководство / Лозинка).
import UserSubscription from './pages/terminal/UserSubscription';
import UserBilling      from './pages/terminal/UserBilling';
import AIChat from './pages/terminal/AIChat';
import AITeamHome from './pages/terminal/AITeamHome';
import { ChatDockProvider } from './contexts/ChatDockContext';
import AgentChatDock from './components/chatbot/AgentChatDock';
import { ActivityTracker } from './lib/activityTracker';
import MarketingAIChat from './pages/terminal/MarketingAIChat';
import ContractAnalysis from './pages/terminal/ContractAnalysis';
import RequestsPage from './pages/terminal/proRequests/RequestsPage';
// import CompleteProfile from './pages/terminal/CompleteProfile';
import SimpleCompleteProfile from './pages/terminal/SimpleCompleteProfile';
import Education from './pages/terminal/Education';
import CourseDetail from './pages/terminal/CourseDetail';
import CourseLesson from './pages/terminal/CourseLesson';
import Credits from './pages/terminal/Credits';
import Invite from './pages/terminal/Invite';
import MyTemplates from './pages/terminal/MyTemplates';
import ClientsPage from './pages/terminal/Clients';
import MyTemplateBuilder from './pages/terminal/MyTemplateBuilder';
import TemplateFormFill from './pages/terminal/TemplateFormFill';
import TemplateEdit from './pages/terminal/TemplateEdit';
import TemplateHistory from './pages/terminal/TemplateHistory';
import TemplateBulkGenerate from './pages/terminal/TemplateBulkGenerate';
import TemplateMarketplace from './pages/terminal/TemplateMarketplace';

// Marketing Pages
import Marketing from './pages/terminal/marketing/Marketing';
import MarketingPerformanceReportPage from './pages/terminal/marketing/MarketingPerformanceReportPage';

import TerminationAgreementPage from './pages/terminal/documents/employment/TerminationAgreementPage';
import ConfirmationOfEmploymentPage from './pages/terminal/documents/employment/ConfirmationOfEmploymentPage';
import EmploymentAgreementPage from './pages/terminal/documents/employment/EmploymentAgreementPage';
import TerminationDecisionDueToDurationPage from './pages/terminal/documents/employment/TerminationDecisionDueToDurationPage';
import TerminationWarningPage from './pages/terminal/documents/employment/TerminationWarningPage';
import TerminationPersonalReasonsPage from './pages/terminal/documents/employment/TerminationPersonalReasonsPage';
import EmploymentAnnexPage from './pages/terminal/documents/employment/EmploymentAnnexPage';
import WarningLetterPage from './pages/terminal/documents/employment/WarningLetterPage';
import TerminationDueToFaultPage from './pages/terminal/documents/employment/TerminationDueToFaultPage';
import TerminationByEmployeeRequestPage from './pages/terminal/documents/employment/TerminationByEmployeeRequestPage';
import BonusPaymentPage from './pages/terminal/documents/employment/BonusPaymentPage';
import BonusDecisionPage from './pages/terminal/documents/employment/BonusDecisionPage';
import AnnualLeaveBonusDecisionPage from './pages/terminal/documents/employment/AnnualLeaveBonusDecisionPage';
import EmployeeDamagesStatementPage from './pages/terminal/documents/employment/EmployeeDamagesStatementPage';
import TerminationDueToAgeLimitPage from './pages/terminal/documents/employment/TerminationDueToAgeLimitPage';
import OrganizationActPage from './pages/terminal/documents/employment/OrganizationActPage';
import MandatoryBonusPage from './pages/terminal/documents/employment/MandatoryBonusPage';
import RentAgreementPage from './pages/terminal/documents/contracts/RentAgreementPage';
import NdaPage from './pages/terminal/documents/contracts/NdaPage';
import MediationAgreementPage from './pages/terminal/documents/contracts/MediationAgreementPage';
import DebtAssumptionAgreementPage from './pages/terminal/documents/contracts/DebtAssumptionAgreementPage';
import SaasAgreementPage from './pages/terminal/documents/contracts/SaasAgreementPage';
import ServicesContractPage from './pages/terminal/documents/contracts/ServicesContractPage';
import LoanAgreementPage from './pages/terminal/documents/contracts/LoanAgreementPage';
import CompanyChangesPage from './pages/terminal/documents/centralRegister/CompanyChangesPage';
import CompanyFormationPage from './pages/terminal/documents/centralRegister/CompanyFormationPage';
import CapitalReductionPage from './pages/terminal/documents/centralRegister/CapitalReductionPage';
import VehicleSalePurchaseAgreementPage from './pages/terminal/documents/obligations/VehicleSalePurchaseAgreementPage';
import PersonalDataRulebookPage from './pages/terminal/documents/rulebooks/PersonalDataRulebookPage';
import CashRegisterMaximumDecisionPage from './pages/terminal/documents/accounting/CashRegisterMaximumDecisionPage';
import InvoiceSigningAuthorizationPage from './pages/terminal/documents/accounting/InvoiceSigningAuthorizationPage';
import WriteOffDecisionPage from './pages/terminal/documents/accounting/WriteOffDecisionPage';
import DividendPaymentDecisionPage from './pages/terminal/documents/accounting/DividendPaymentDecisionPage';
import AnnualAccountsAdoptionPage from './pages/terminal/documents/accounting/AnnualAccountsAdoptionPage';
import EmployeeStockPurchasePlanPage from './pages/terminal/documents/other/EmployeeStockPurchasePlanPage';
import MasterServicesAgreementPage from './pages/terminal/documents/other/MasterServicesAgreementPage';
import WarningBeforeLawsuitPage from './pages/terminal/documents/other/WarningBeforeLawsuitPage';
import GeneralConditions from './pages/terminal/GeneralConditions';
import VerificationResult from './pages/VerificationResult';

// Document Pages
// Employment
// import AnnexEmploymentAgreement from './pages/terminal/documents/contracts/AnnexEmploymentAgreement';
import AnnualLeaveDecisionPage from './pages/terminal/documents/employment/AnnualLeaveDecisionPage';
import UnpaidLeaveDecisionPage from './pages/terminal/documents/employment/UnpaidLeaveDecisionPage';
import DisciplinaryActionPage from './pages/terminal/documents/employment/DisciplinaryActionPage';
import DeathCompensationDecisionPage from './pages/terminal/documents/employment/DeathCompensationDecisionPage';
// import ConfirmationOfEmploymentPage from './pages/terminal/documents/labourLaw/ConfirmationOfEmploymentPage'; // Assuming this component will be created

// import HealthAndSafetyPolicyPage from './pages/terminal/documents/healthAndSafety/HealthAndSafetyPolicyPage';
// import WorkplaceHarassmentPolicyPage from './pages/terminal/documents/healthAndSafety/WorkplaceHarassmentPolicyPage';
import ConsentForPersonalDataProcessingPage from './pages/terminal/documents/personalDataProtection/ConsentForPersonalDataProcessingPage';
import PoliticsForDataProtectionPage from './pages/terminal/documents/personalDataProtection/PoliticsForDataProtectionPage';
import ProcedureForEstimationPage from './pages/terminal/documents/personalDataProtection/ProcedureForEstimationPage';
// import GdprCompanyPoliticsPage from './pages/terminal/documents/personalDataProtection/GdprCompanyPoliticsPage';
// import PrivacyPolicyPage from './pages/terminal/documents/personalDataProtection/PrivacyPolicyPage';

// Verification Components
import CompanyVerificationSingle from './components/terminal/CompanyVerificationSingle';
import VerificationRequired from './components/common/VerificationRequired';

// Auth Components
import PrivateRoute from './components/common/PrivateRoute';
import AuthCallback from './components/common/AuthCallback';
import Redeem from './pages/Redeem';
import Join from './pages/Join';
import PromoRedeemWatcher from './components/PromoRedeemWatcher';
import PendingAiQuestion from './components/PendingAiQuestion';

import './styles/global.css';

function App() {
  const location = useLocation();

  // Track page views on route changes
  useEffect(() => {
    trackPageView(location.pathname + location.search);
  }, [location]);

  // New page → start at the top. Without this the SPA keeps the previous page's
  // scroll position, so a link clicked near the footer opened the next page at
  // its footer. Back/forward (POP) and #anchor links keep their own position.
  const navType = useNavigationType();
  useEffect(() => {
    if (navType === 'POP' || location.hash) return;
    window.scrollTo(0, 0);
  }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // SITE MODE: nexa.mk (main storefront) under construction — hides everything
  // incl. login/signup. leads.nexa.mk (Pro) is unaffected. Flip the flag in
  // config/construction.js to go back live.
  if (UNDER_CONSTRUCTION && getStorefront() !== 'leads') {
    return <UnderConstruction />;
  }

  return (
    <ChatDockProvider>
    <PromoRedeemWatcher />
    <PendingAiQuestion />
    <Routes>
      {/* Public Routes — de-merge Phase 3: '/' resolves per storefront host. */}
      <Route path="/" element={getStorefront() === 'leads' ? <LeadsHome /> : <Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/redeem" element={<Redeem />} />
      <Route path="/join" element={<Join />} />
      <Route path="/proverka" element={<Proverka />} />
      <Route path="/proverka-rabotodavac" element={<EmployerBadgeCheck />} />
      <Route path="/test-biznis" element={<CareerTest key="biznis" test="biznis" />} />
      <Route path="/test-biznis/r/:code" element={<CareerShared test="biznis" />} />
      <Route path="/test-rabota" element={<CareerTest key="rabota" test="rabota" />} />
      <Route path="/test-rabota/r/:code" element={<CareerShared test="rabota" />} />
      <Route path="/procenka-biznis" element={<BusinessValuation />} />
      {/* Јавни алатки (tasks/public-tools-plan.md): same calculators as the Terminal, surface="public". */}
      <Route path="/alatki" element={<ToolsHub />} />
      <Route path="/alatki/dokumenti" element={<DocumentsIndex />} />
      <Route path="/alatki/dokumenti/:slug" element={<PublicDocumentPreview />} />
      <Route path="/alatki/ai-tim" element={<AiTeamPublic />} />
      <Route path="/alatki/:group" element={<ToolsGroupPage />} />
      <Route path="/alatki/:group/:slug" element={<ToolPeekPage />} />
      <Route path="/alatki/neto-plata" element={<SalaryCalculator surface="public" />} />
      <Route path="/alatki/kaznena-kamata" element={<PenaltyInterestCalculator surface="public" />} />
      <Route path="/alatki/danok-na-dobivka" element={<ProfitTaxCalculator surface="public" />} />
      <Route path="/alatki/dnevnici-stranstvo" element={<PerDiemCalculator surface="public" />} />
      <Route path="/kalkulator-plata" element={<Navigate to="/alatki/neto-plata" replace />} />
      <Route path="/badge/:token" element={<BadgeVerify />} />
      <Route path="/f/:slug" element={<PublicProfile />} />
      <Route path="/karakter/:token" element={<CharacterAssessment />} />
      <Route path="/interview/:token" element={<InterviewForm />} />
      <Route path="/smetkovoditeli" element={<Accountants />} />
      <Route path="/pricing" element={<Navigate to="/#paketi" replace />} />
      <Route path="/uslugi" element={<Navigate to="/uslugi/organizaciski-razvoj" replace />} />
      <Route path="/uslugi/:slug" element={<ServicePage />} />
      <Route path="/contact" element={<ContactPublic />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      {/* <Route path="/complete-profile" element={<CompleteProfile />} /> */}
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/auth/success" element={<AuthCallback />} />

      {/* Public Blog Routes (SEO-friendly, excerpt only) */}
      <Route path="/blog" element={<Blog />} />
      <Route path="/blog/:id" element={<BlogPost />} />

      {/* Public SEO Pages */}
      <Route path="/topics" element={<TopicLanding />} />
      <Route path="/residence" element={<TopicLanding />} />
      <Route path="/employment" element={<TopicLanding />} />
      <Route path="/trademark" element={<TopicLanding />} />
      <Route path="/corporate" element={<TopicLanding />} />

      {/* Public Legal Pages */}
      <Route path="/privacy-policy" element={<PrivacyPolicy />} />
      <Route path="/terms-conditions" element={<TermsAndConditions />} />

      {/* Provider Response - Public (no auth required) */}
      <Route path="/provider-response/:token" element={<ProviderResponse />} />

      {/* Shared Document Viewer - Public (no auth required) */}
      <Route path="/shared/:shareToken" element={<SharedDocument />} />
      <Route path="/dokument/:token" element={<PublicDocumentPage />} />
      <Route path="/predmet/:token" element={<CaseStatus />} />
      <Route path="/ponuda/:token" element={<PublicQuote />} />

      {/* Document Preview - Public (no auth required) */}
      <Route path="/preview/:documentType" element={<DocumentPreviewPage />} />

      {/* Private Terminal Routes */}
      <Route path="/terminal" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      {/* Legacy/stale link safety net — the dashboard lives at /terminal, not /terminal/dashboard. */}
      <Route path="/terminal/dashboard" element={<Navigate to="/terminal" replace />} />
      <Route path="/terminal/complete-profile" element={<PrivateRoute><CompanyVerificationSingle /></PrivateRoute>} />
      <Route path="/terminal/badge-claim" element={<PrivateRoute><BadgeClaim /></PrivateRoute>} />
      <Route path="/terminal/moja-znachka" element={<PrivateRoute><MyBadge /></PrivateRoute>} />
      <Route path="/terminal/karakter" element={<PrivateRoute><CharacterAssessments /></PrivateRoute>} />
      <Route path="/terminal/interviews/scan" element={<PrivateRoute><Interviews type="scan" /></PrivateRoute>} />
      <Route path="/terminal/interviews/exit" element={<PrivateRoute><Interviews type="exit" /></PrivateRoute>} />
      <Route path="/terminal/nabavki" element={<PrivateRoute><ProcurementRegister /></PrivateRoute>} />
      <Route path="/terminal/plan/:test" element={<PrivateRoute><CareerPlan /></PrivateRoute>} />
      <Route path="/terminal/kalkulatori/plata" element={<PrivateRoute><SalaryCalculator /></PrivateRoute>} />
      <Route path="/terminal/kalkulatori/kaznena-kamata" element={<PrivateRoute><PenaltyInterestCalculator /></PrivateRoute>} />
      <Route path="/terminal/kalkulatori/danok-na-dobivka" element={<PrivateRoute><ProfitTaxCalculator /></PrivateRoute>} />
      <Route path="/terminal/kalkulatori/dnevnici-stranstvo" element={<PrivateRoute><PerDiemCalculator /></PrivateRoute>} />
      <Route path="/terminal/documents" element={<PrivateRoute><VerificationRequired><DocumentGen /></VerificationRequired></PrivateRoute>} />
      {/* Договори — Contract Management System (master-plan Phase 2) */}
      <Route path="/terminal/contracts" element={<PrivateRoute><VerificationRequired><Contracts /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/sales" element={<PrivateRoute><VerificationRequired><SalesFunnel /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/objavi" element={<PrivateRoute><VerificationRequired><Posts /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/ponudi" element={<PrivateRoute><VerificationRequired><Quotes /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/ponudi/:id" element={<PrivateRoute><VerificationRequired><QuoteEditor /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/contracts/new" element={<PrivateRoute><VerificationRequired><ContractForm /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/contracts/:id" element={<PrivateRoute><VerificationRequired><ContractDetail /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/contracts/:id/edit" element={<PrivateRoute><VerificationRequired><ContractForm /></VerificationRequired></PrivateRoute>} />
      {/* Вработени — HR module (employee registry + leave + reminders) */}
      {/* Најди странски работници — open to every logged-in user (no verification gate) */}
      <Route path="/terminal/stranski-rabotnici" element={<PrivateRoute><ForeignWorkers /></PrivateRoute>} />
      <Route path="/terminal/employees" element={<PrivateRoute><VerificationRequired><Employees /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/employees/new" element={<PrivateRoute><VerificationRequired><EmployeeForm /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/employees/:id" element={<PrivateRoute><VerificationRequired><EmployeeDetail /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/employees/:id/edit" element={<PrivateRoute><VerificationRequired><EmployeeForm /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/cases" element={<PrivateRoute><VerificationRequired><Cases /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/cases/new" element={<PrivateRoute><VerificationRequired><CaseForm /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/cases/:id" element={<PrivateRoute><VerificationRequired><CaseDetail /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/cases/:id/edit" element={<PrivateRoute><VerificationRequired><CaseForm /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/generator" element={<PrivateRoute><VerificationRequired><DocumentGeneratorPage /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/:categoryId/:templateId" element={<PrivateRoute><VerificationRequired><DocumentTemplateGenerator /></VerificationRequired></PrivateRoute>} />
      {/* <Route path="/terminal/documents/contracts/annex-employment-agreement" element={<PrivateRoute><AnnexEmploymentAgreement /></PrivateRoute>} /> */}
      <Route path="/terminal/documents/employment/annual-leave-decision" element={<PrivateRoute><VerificationRequired><AnnualLeaveDecisionPage /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/unpaid-leave-decision" element={<PrivateRoute><VerificationRequired><UnpaidLeaveDecisionPage /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/disciplinary-action" element={<PrivateRoute><VerificationRequired><DisciplinaryActionPage /></VerificationRequired></PrivateRoute>} />
      {/* <Route path="/terminal/documents/labourLaw/confirmation-of-employment" element={<PrivateRoute><ConfirmationOfEmploymentPage /></PrivateRoute>} /> */}
      {/* <Route path="/terminal/documents/health-safety/health-safety-policy" element={<PrivateRoute><HealthAndSafetyPolicyPage /></PrivateRoute>} /> */}
      {/* <Route path="/terminal/documents/health-safety/workplace-harassment-policy" element={<PrivateRoute><WorkplaceHarassmentPolicyPage /></PrivateRoute>} /> */}
      <Route path="/terminal/documents/personal-data-protection/consent-for-personal-data-processing" element={<PrivateRoute><ConsentForPersonalDataProcessingPage /></PrivateRoute>} />
      <Route path="/terminal/documents/personal-data-protection/politics-for-data-protection" element={<PrivateRoute><PoliticsForDataProtectionPage /></PrivateRoute>} />
      <Route path="/terminal/documents/personal-data-protection/procedure-for-estimation" element={<PrivateRoute><ProcedureForEstimationPage /></PrivateRoute>} />
      {/* <Route path="/terminal/documents/personal-data-protection/gdpr-company-politics" element={<PrivateRoute><GdprCompanyPoliticsPage /></PrivateRoute>} /> */}
      {/* <Route path="/terminal/documents/personal-data-protection/privacy-policy" element={<PrivateRoute><PrivacyPolicyPage /></PrivateRoute>} /> */}
      <Route path="/terminal/legal-screening" element={<PrivateRoute><VerificationRequired><LegalScreening /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/employment-part1" element={<PrivateRoute><VerificationRequired><EmploymentPart1Questionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/employment-part1/report/:id" element={<PrivateRoute><VerificationRequired><EmploymentPart1Report /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/employment-part2" element={<PrivateRoute><VerificationRequired><EmploymentPart2Questionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/employment-part2/report/:id" element={<PrivateRoute><VerificationRequired><EmploymentPart2Report /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/employment-part3" element={<PrivateRoute><VerificationRequired><EmploymentPart3Questionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/employment-part3/report/:id" element={<PrivateRoute><VerificationRequired><EmploymentPart3Report /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/employment-part4" element={<PrivateRoute><VerificationRequired><EmploymentPart4Questionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/employment-part4/report/:id" element={<PrivateRoute><VerificationRequired><EmploymentPart4Report /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/health-safety" element={<PrivateRoute><VerificationRequired><HealthAndSafetyQuestionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/health-safety/report/:id" element={<PrivateRoute><VerificationRequired><HealthAndSafetyReport /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/gdpr" element={<PrivateRoute><VerificationRequired><GDPRQuestionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/gdpr/report/:id" element={<PrivateRoute><VerificationRequired><GDPRReport /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/archives" element={<PrivateRoute><VerificationRequired><ArchivesQuestionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/archives/report/:id" element={<PrivateRoute><VerificationRequired><ArchivesReport /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/protection-rescue" element={<PrivateRoute><VerificationRequired><ProtectionRescueQuestionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/protection-rescue/report/:id" element={<PrivateRoute><VerificationRequired><ProtectionRescueReport /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/waste-management" element={<PrivateRoute><VerificationRequired><WasteManagementQuestionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/waste-management/report/:id" element={<PrivateRoute><VerificationRequired><WasteManagementReport /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/tax-profit" element={<PrivateRoute><VerificationRequired><TaxProfitQuestionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/tax-profit/report/:id" element={<PrivateRoute><VerificationRequired><TaxProfitReport /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/tax-vat" element={<PrivateRoute><VerificationRequired><TaxVatQuestionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/tax-vat/report/:id" element={<PrivateRoute><VerificationRequired><TaxVatReport /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/tax-payroll" element={<PrivateRoute><VerificationRequired><TaxPayrollQuestionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/tax-payroll/report/:id" element={<PrivateRoute><VerificationRequired><TaxPayrollReport /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/tax-general" element={<PrivateRoute><VerificationRequired><TaxGeneralQuestionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/tax-general/report/:id" element={<PrivateRoute><VerificationRequired><TaxGeneralReport /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/general" element={<PrivateRoute><VerificationRequired><GeneralQuestionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/legal-screening/general/report/:id" element={<PrivateRoute><VerificationRequired><GeneralReport /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/marketing-screening" element={<PrivateRoute><VerificationRequired><MarketingQuestionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/marketing-screening/report/:id" element={<PrivateRoute><VerificationRequired><MarketingReport /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/cyber-screening" element={<PrivateRoute><VerificationRequired><CyberQuestionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/cyber-screening/report/:id" element={<PrivateRoute><VerificationRequired><CyberReport /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/hr-screening" element={<PrivateRoute><VerificationRequired><HRQuestionnaire /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/hr-screening/report/:id" element={<PrivateRoute><VerificationRequired><HRReport /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/clients" element={<PrivateRoute><ClientsPage /></PrivateRoute>} />
      <Route path="/terminal/my-templates" element={<PrivateRoute><VerificationRequired><MyTemplates /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/my-templates/new" element={<PrivateRoute><VerificationRequired><MyTemplateBuilder /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/my-templates/:templateId/fill" element={<PrivateRoute><VerificationRequired><TemplateFormFill /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/my-templates/:templateId/edit" element={<PrivateRoute><VerificationRequired><TemplateEdit /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/my-templates/history" element={<PrivateRoute><VerificationRequired><TemplateHistory /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/my-templates/:templateId/bulk" element={<PrivateRoute><VerificationRequired><TemplateBulkGenerate /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/template-marketplace" element={<PrivateRoute><VerificationRequired><TemplateMarketplace /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/ai-team" element={<PrivateRoute><VerificationRequired><AITeamHome /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/ai-chat" element={<PrivateRoute><VerificationRequired><AIChat /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/marketing-ai" element={<PrivateRoute><VerificationRequired><MarketingAIChat /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/contract-analysis" element={<PrivateRoute><VerificationRequired><ContractAnalysis /></VerificationRequired></PrivateRoute>} />
      {/* Ask-a-Pro / Queries (Барања) — role-aware single component */}
      <Route path="/terminal/requests" element={<PrivateRoute><VerificationRequired><RequestsPage view="mine" /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/pro/conversations" element={<PrivateRoute><VerificationRequired><RequestsPage view="pro" /></VerificationRequired></PrivateRoute>} />
      {/* Legacy split views — kept so old links/notifications still resolve. */}
      <Route path="/terminal/pro/board" element={<PrivateRoute><VerificationRequired><RequestsPage view="pro" /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/pro/requests" element={<PrivateRoute><VerificationRequired><RequestsPage view="pro" /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/admin-user/requests" element={<PrivateRoute><VerificationRequired><RequestsPage view="admin" /></VerificationRequired></PrivateRoute>} />
      {/* Parked scope (master-plan Phase 0.4): Investments and FindLawyer are
          off-strategy surfaces — old links redirect into the core product. */}
      <Route path="/terminal/investments" element={<Navigate to="/terminal" replace />} />
      <Route path="/terminal/investments/:investmentId" element={<Navigate to="/terminal" replace />} />
      <Route path="/terminal/contact" element={<PrivateRoute><Contact /></PrivateRoute>} />
      <Route path="/terminal/find-lawyer" element={<Navigate to="/terminal/sourcing" replace />} />
      <Route path="/terminal/disclaimer" element={<PrivateRoute><Disclaimer /></PrivateRoute>} />
      <Route path="/terminal/privacy-policy" element={<PrivateRoute><TerminalPrivacyPolicy /></PrivateRoute>} />
      <Route path="/terminal/my-data" element={<PrivateRoute><MyData /></PrivateRoute>} />
      <Route path="/terminal/terms-conditions" element={<PrivateRoute><TerminalTermsAndConditions /></PrivateRoute>} />
      {/* /terminal/user merged into /terminal/subscription (Сметка + Лозинка) */}
      <Route path="/terminal/user" element={<Navigate to="/terminal/subscription" replace />} />
      <Route path="/terminal/subscription" element={<PrivateRoute><UserSubscription /></PrivateRoute>} />
      <Route path="/terminal/billing"      element={<PrivateRoute><UserBilling /></PrivateRoute>} />
      <Route path="/terminal/verification" element={<PrivateRoute><CompanyVerificationSingle /></PrivateRoute>} />
      <Route path="/terminal/education" element={<PrivateRoute><VerificationRequired><Education /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/education/course/:courseId" element={<PrivateRoute><VerificationRequired><CourseDetail /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/education/course/:courseId/lesson/:lessonId" element={<PrivateRoute><VerificationRequired><CourseLesson /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/credits" element={<PrivateRoute><Credits /></PrivateRoute>} />
      <Route path="/terminal/invite" element={<PrivateRoute><Invite /></PrivateRoute>} />

      {/* Marketing Documents */}
      <Route path="/terminal/marketing" element={<PrivateRoute><VerificationRequired><Marketing /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/marketing/performance-report" element={<PrivateRoute><VerificationRequired><MarketingPerformanceReportPage /></VerificationRequired></PrivateRoute>} />

      {/* General Conditions */}
      <Route path="/general-conditions" element={<GeneralConditions />} />
      
      {/* Verification Result */}
      <Route path="/verification-result" element={<VerificationResult />} />

      {/* Employment */}
      <Route path="/terminal/documents/employment/termination-agreement" element={<PrivateRoute><VerificationRequired><TerminationAgreementPage /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/confirmation-of-employment" element={<PrivateRoute><VerificationRequired><ConfirmationOfEmploymentPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/employment-agreement" element={<PrivateRoute><VerificationRequired><EmploymentAgreementPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/termination-decision-due-to-duration" element={<PrivateRoute><VerificationRequired><TerminationDecisionDueToDurationPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/termination-warning" element={<PrivateRoute><VerificationRequired><TerminationWarningPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/termination-personal-reasons" element={<PrivateRoute><VerificationRequired><TerminationPersonalReasonsPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/employment-annex" element={<PrivateRoute><VerificationRequired><EmploymentAnnexPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/warning-letter" element={<PrivateRoute><VerificationRequired><WarningLetterPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/termination-due-to-fault" element={<PrivateRoute><VerificationRequired><TerminationDueToFaultPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/termination-by-employee-request" element={<PrivateRoute><VerificationRequired><TerminationByEmployeeRequestPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/bonus-payment" element={<PrivateRoute><VerificationRequired><BonusPaymentPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/bonus-decision" element={<PrivateRoute><VerificationRequired><BonusDecisionPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/annual-leave-bonus-decision" element={<PrivateRoute><VerificationRequired><AnnualLeaveBonusDecisionPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/employee-damages-statement" element={<PrivateRoute><VerificationRequired><EmployeeDamagesStatementPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/termination-due-to-age-limit" element={<PrivateRoute><VerificationRequired><TerminationDueToAgeLimitPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/organization-act" element={<PrivateRoute><VerificationRequired><OrganizationActPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/mandatory-bonus" element={<PrivateRoute><VerificationRequired><MandatoryBonusPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/employment/death-compensation-decision" element={<PrivateRoute><VerificationRequired><DeathCompensationDecisionPage/></VerificationRequired></PrivateRoute>} />

      {/* Contracts */}
      <Route path="/terminal/documents/contracts/rent-agreement" element={<PrivateRoute><VerificationRequired><RentAgreementPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/contracts/nda" element={<PrivateRoute><VerificationRequired><NdaPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/contracts/mediation-agreement" element={<PrivateRoute><VerificationRequired><MediationAgreementPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/contracts/debt-assumption-agreement" element={<PrivateRoute><VerificationRequired><DebtAssumptionAgreementPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/contracts/saas-agreement" element={<PrivateRoute><VerificationRequired><SaasAgreementPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/contracts/services-contract" element={<PrivateRoute><VerificationRequired><ServicesContractPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/contracts/loan-agreement" element={<PrivateRoute><VerificationRequired><LoanAgreementPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/obligations/vehicle-sale-purchase-agreement" element={<PrivateRoute><VerificationRequired><VehicleSalePurchaseAgreementPage/></VerificationRequired></PrivateRoute>} />

      {/* Rulebooks */}
      <Route path="/terminal/documents/rulebooks/personal-data-rulebook" element={<PrivateRoute><VerificationRequired><PersonalDataRulebookPage/></VerificationRequired></PrivateRoute>} />

      {/* Accounting Documents */}
      <Route path="/terminal/documents/accounting/cash-register-maximum-decision" element={<PrivateRoute><VerificationRequired><CashRegisterMaximumDecisionPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/accounting/invoice-signing-authorization" element={<PrivateRoute><VerificationRequired><InvoiceSigningAuthorizationPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/accounting/write-off-decision" element={<PrivateRoute><VerificationRequired><WriteOffDecisionPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/accounting/dividend-payment-decision" element={<PrivateRoute><VerificationRequired><DividendPaymentDecisionPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/accounting/annual-accounts-adoption" element={<PrivateRoute><VerificationRequired><AnnualAccountsAdoptionPage/></VerificationRequired></PrivateRoute>} />

      {/* Other Business Documents */}
      <Route path="/terminal/documents/other/employee-stock-purchase-plan" element={<PrivateRoute><VerificationRequired><EmployeeStockPurchasePlanPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/other/master-services-agreement" element={<PrivateRoute><VerificationRequired><MasterServicesAgreementPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/other/warning-before-lawsuit" element={<PrivateRoute><VerificationRequired><WarningBeforeLawsuitPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/central-register/company-changes" element={<PrivateRoute><VerificationRequired><CompanyChangesPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/central-register/company-formation" element={<PrivateRoute><VerificationRequired><CompanyFormationPage/></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/documents/central-register/capital-reduction" element={<PrivateRoute><VerificationRequired><CapitalReductionPage/></VerificationRequired></PrivateRoute>} />

      {/* Admin Routes */}
      <Route path="/terminal/admin/blogs" element={<PrivateRoute><ManageBlogs /></PrivateRoute>} />
      <Route path="/terminal/admin/blogs/add" element={<PrivateRoute><AddBlog /></PrivateRoute>} />
      <Route path="/terminal/admin/blogs/edit/:id" element={<PrivateRoute><EditBlog /></PrivateRoute>} />
      <Route path="/terminal/admin/updates" element={<PrivateRoute><ManageUpdates /></PrivateRoute>} />
      <Route path="/terminal/admin/users" element={<PrivateRoute><EnhancedManageUsers /></PrivateRoute>} />
      <Route path="/terminal/admin/subscriptions" element={<PrivateRoute><ManageSubscriptions /></PrivateRoute>} />
      <Route path="/terminal/admin/all-users" element={<PrivateRoute><AllUsers /></PrivateRoute>} />
      <Route path="/terminal/admin/invited-prospects" element={<PrivateRoute><InvitedProspects /></PrivateRoute>} />
      <Route path="/terminal/admin/contact-lists" element={<PrivateRoute><ContactLists /></PrivateRoute>} />
      <Route path="/terminal/admin/proverka-funnel" element={<PrivateRoute><ProverkaFunnel /></PrivateRoute>} />
      <Route path="/terminal/admin/public-tools" element={<PrivateRoute><PublicToolsFunnel /></PrivateRoute>} />
      <Route path="/terminal/admin/pro-invoices" element={<PrivateRoute><AdminProInvoices /></PrivateRoute>} />
      <Route path="/terminal/team" element={<PrivateRoute><Team /></PrivateRoute>} />
      <Route path="/terminal/provider-profile" element={<PrivateRoute><ProviderProfile /></PrivateRoute>} />
      <Route path="/terminal/moj-profil" element={<PrivateRoute><MyProfile /></PrivateRoute>} />
      <Route path="/terminal/f/:slug" element={<PrivateRoute><CompanyProfile /></PrivateRoute>} />
      <Route path="/terminal/admin-user" element={<PrivateRoute><AdminUserDashboard /></PrivateRoute>} />
      <Route path="/terminal/admin-user/leads" element={<PrivateRoute><LeadsInbox /></PrivateRoute>} />
      <Route path="/terminal/change-password" element={<PrivateRoute><ChangePassword /></PrivateRoute>} />
      <Route path="/terminal/admin/leads" element={<PrivateRoute><ManageLeads /></PrivateRoute>} />
      <Route path="/terminal/admin/service-providers" element={<PrivateRoute><ManageServiceProviders /></PrivateRoute>} />
      <Route path="/terminal/admin/offer-requests" element={<PrivateRoute><ManageOfferRequests /></PrivateRoute>} />
      <Route path="/terminal/admin/chatbot" element={<PrivateRoute><ManageChatbot /></PrivateRoute>} />

      {/* Nexa 3.0 stubs */}
      {/* Маркетинг hub — Блог статии + Банер во билтенот (all subscribers) */}
      <Route path="/terminal/marketing-hub"          element={<PrivateRoute><MarketingHub /></PrivateRoute>} />
      <Route path="/terminal/blogs"                  element={<Navigate to="/terminal/marketing-hub?tab=blog" replace />} />
      <Route path="/terminal/leads"                  element={<PrivateRoute><LeadsPage /></PrivateRoute>} />
      <Route path="/terminal/topics-qa"              element={<PrivateRoute><TopicsQAPage /></PrivateRoute>} />
      {/* Виртуелен саем — /admin before /:id */}
      <Route path="/terminal/fair"                   element={<PrivateRoute><FairPage /></PrivateRoute>} />
      <Route path="/terminal/sourcing"               element={<PrivateRoute><VerificationRequired><SourcingRequestPage /></VerificationRequired></PrivateRoute>} />
      <Route path="/terminal/admin/fair"             element={<PrivateRoute><FairModerationPage /></PrivateRoute>} />
      <Route path="/terminal/fair/:id"               element={<PrivateRoute><FairBoothDetailPage /></PrivateRoute>} />
      <Route path="/terminal/ai/stance"              element={<PrivateRoute><StancePreferencesPage /></PrivateRoute>} />
      <Route path="/terminal/admin/inquiries"        element={<PrivateRoute><AdminInquiriesPage /></PrivateRoute>} />

      {/* Nexa 3.0 · 04 — Blog submission workflow */}
      <Route path="/terminal/blogs/submit"           element={<PrivateRoute><SubmitBlogPage /></PrivateRoute>} />
      {/* Legacy sub-tabs merged into the unified /terminal/blogs hub */}
      <Route path="/terminal/blogs/my-submissions"   element={<Navigate to="/terminal/blogs" replace />} />
      <Route path="/terminal/blogs/published"        element={<Navigate to="/terminal/blogs" replace />} />
      <Route path="/terminal/admin/blogs/pending"    element={<PrivateRoute><PendingBlogSubmissionsPage /></PrivateRoute>} />
      <Route path="/terminal/admin/newsletter-ads"   element={<PrivateRoute><NewsletterAdBookingsPage /></PrivateRoute>} />

      {/* Nexa 3.0 · 05 — Inquiry Board (admin) */}
      <Route path="/terminal/admin/inquiries/new"    element={<PrivateRoute><AdminInquiryNewPage /></PrivateRoute>} />
      <Route path="/terminal/admin/inquiries/:id"    element={<PrivateRoute><AdminInquiryDetailPage /></PrivateRoute>} />

      {/* Nexa 3.0 · 06 — Topics Q&A authoring */}
      <Route path="/terminal/topics-qa/answer/:id"            element={<PrivateRoute><AnswerTopicPage /></PrivateRoute>} />
      <Route path="/terminal/admin/topics/worklist"           element={<PrivateRoute><AdminTopicsWorklistPage /></PrivateRoute>} />
      <Route path="/terminal/admin/topics/worklist/new"       element={<PrivateRoute><AdminTopicsWorklistNewPage /></PrivateRoute>} />
      <Route path="/terminal/admin/topics/worklist/:id/edit"  element={<PrivateRoute><AdminTopicsWorklistEditPage /></PrivateRoute>} />
      <Route path="/terminal/admin/topics/submissions"        element={<PrivateRoute><AdminTopicsSubmissionsPage /></PrivateRoute>} />
      <Route path="/terminal/admin/topics/submissions/:id"    element={<PrivateRoute><AdminTopicsSubmissionDetailPage /></PrivateRoute>} />

      {/* Unknown URL → noindex 404 (was a blank page). */}
      <Route path="*" element={<NotFound />} />
    </Routes>
    <AgentChatDock />
    <ActivityTracker />
    </ChatDockProvider>
  );
}

export default App;