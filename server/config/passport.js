const { ObjectId } = require("mongodb");
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const LinkedInStrategy = require("passport-linkedin-oauth2").Strategy;
const LocalStrategy = require("passport-local").Strategy;
const JwtStrategy = require("passport-jwt").Strategy;
const ExtractJwt = require("passport-jwt").ExtractJwt;
const bcrypt = require("bcryptjs");
const UserService = require("../services/userService");
const { isValidFounderInvite } = require("../utils/founderInvite");

// JWT options — no hardcoded secret fallback. server.js aborts at boot if
// JWT_SECRET is unset, so a public default key can never be used to verify tokens.
const jwtOptions = {
  jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
  secretOrKey: process.env.JWT_SECRET,
};

module.exports = (db) => {
  const userService = new UserService(db);

  // JWT Strategy for token authentication
  passport.use(
    new JwtStrategy(jwtOptions, async (payload, done) => {
      try {
        const user = await userService.findById(payload.id);
        if (user) {
          return done(null, user);
        }
        return done(null, false);
      } catch (error) {
        return done(error, false);
      }
    })
  );

  // Local Strategy for email/password authentication
  passport.use(
    new LocalStrategy(
      {
        usernameField: "email",
        passwordField: "password",
      },
      async (email, password, done) => {
        try {
          const user = await userService.findByEmail(email);

          if (!user) {
            return done(null, false, { message: "User not found" });
          }

          const isMatch = await bcrypt.compare(password, user.password);
          if (!isMatch) {
            return done(null, false, { message: "Incorrect password" });
          }

          return done(null, user);
        } catch (error) {
          return done(error, false);
        }
      }
    )
  );

  // Local Strategy for username/password authentication
  passport.use(
    'local-username',
    new LocalStrategy(
      {
        usernameField: "username",
        passwordField: "password",
      },
      async (username, password, done) => {
        try {
          const user = await userService.findByUsername(username);

          if (!user) {
            return done(null, false, { message: "User not found" });
          }

          const isMatch = await bcrypt.compare(password, user.password);
          if (!isMatch) {
            return done(null, false, { message: "Invalid credentials" });
          }

          return done(null, user);
        } catch (error) {
          return done(error, false);
        }
      }
    )
  );

  // Google OAuth Strategy (only if credentials are provided)
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    console.log('✅ Google OAuth enabled');
    passport.use(
      new GoogleStrategy(
        {
          clientID: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          callbackURL: process.env.GOOGLE_CALLBACK_URL || '/api/auth/google/callback',
          passReqToCallback: true, // read OAuth `state` (storefront + founder invite)
        },
      async (req, accessToken, refreshToken, profile, done) => {
        try {
          const googleEmail = profile.emails?.[0]?.value;
          if (!googleEmail) return done(new Error('Google profile has no email'), false);
          const { normalizeEmail } = require('../utils/emailNormalize');
          const normalized = normalizeEmail(googleEmail);

          // Check if user already exists by Google ID or normalized email.
          let user = await userService.findByGoogleId(profile.id);
          if (!user) user = await userService.findByNormalizedEmail(normalized);
          if (!user) user = await userService.findByEmail(googleEmail);

          if (user) {
            // Existing account: attach Google ID + ensure emailVerified=true.
            const patch = {};
            if (!user.googleId)        patch.googleId        = profile.id;
            if (!user.normalizedEmail) patch.normalizedEmail = normalized;
            if (!user.emailVerified)   { patch.emailVerified = true; patch.emailVerifiedAt = new Date(); }
            if (Object.keys(patch).length > 0) {
              await userService.updateUser(user._id, patch);
              Object.assign(user, patch);
            }
            return done(null, user);
          }

          // New account via Google. Pro (leads.nexa.mk) is invite-only: a fresh
          // leads signup must carry a valid founder invite in the OAuth `state`,
          // otherwise we create NOTHING (no locked dead-end). nexa.mk/main is
          // unaffected — free Basic self-serve stays open.
          let sfState = 'main', inviteState = '', codeState = '';
          try {
            const sp = new URLSearchParams(req?.query?.state || '');
            sfState = sp.get('sf') || 'main';
            inviteState = sp.get('invite') || '';
            codeState = sp.get('code') || '';
          } catch (_) { /* bare/legacy state → treated as main */ }
          // Two valid invitations unlock a new leads (Pro) account: the reusable
          // founder env-token (/join) OR a promo code from a /redeem campaign link
          // (the code itself is validated + redeemed later). Neither → blocked, so
          // there is no self-serve Pro signup and no locked dead-end.
          const invited = isValidFounderInvite(inviteState) || !!codeState.trim();
          if (sfState === 'leads' && !invited) {
            return done(null, false, { message: 'Пристапот за адвокати е само по покана.', code: 'INVITE_REQUIRED' });
          }

          // Eligibility check uses the normalized email so a user can't bypass
          // the lock with `+aliases` or Gmail dots.
          try {
            await userService.assertEmailEligibleForNewAccount(normalized);
          } catch (e) {
            return done(null, false, { message: e.message, code: e.code });
          }

          // Generate a unique username from the email local-part.
          const emailUsername = googleEmail.split('@')[0];
          let username = emailUsername.toLowerCase().replace(/[^a-z0-9_]/g, '_');
          let usernameExists = await userService.findByUsername(username);
          let counter = 1;
          while (usernameExists) {
            username = `${emailUsername.toLowerCase().replace(/[^a-z0-9_]/g, '_')}_${counter}`;
            usernameExists = await userService.findByUsername(username);
            counter++;
          }

          const userData = {
            googleId: profile.id,
            username: username,
            email: googleEmail,
            profileComplete: false,
            isVerified: false,
            emailVerified: true, // Google has verified the email
            signup: { method: 'google', at: new Date() },
            role: 'user',
            // Plan is decided by the storefront / invite in the OAuth callback —
            // never by a first-login modal (the TierOnboardingModal was removed).
            needsTierOnboarding: false,
            companyInfo: {
              companyName: '',
              mission: '',
              website: '',
              industry: '',
              companySize: '',
              role: '',
              description: '',
              crnNumber: '',
              address: '',
              phone: '',
              companyPIN: '',
              taxNumber: '',
              contactEmail: ''
            }
          };

          const newUser = await userService.createUser(userData);
          newUser._justCreated = true; // callback adds new=1 so the client fires GA sign_up
          return done(null, newUser);
        } catch (error) {
          return done(error, false);
        }
      }
    )
    );
  }

  // LinkedIn OAuth Strategy (only if credentials are provided)
  if (process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET) {
    passport.use(
      new LinkedInStrategy(
        {
          clientID: process.env.LINKEDIN_CLIENT_ID,
          clientSecret: process.env.LINKEDIN_CLIENT_SECRET,
          callbackURL: process.env.LINKEDIN_CALLBACK_URL || '/api/auth/linkedin/callback',
          scope: ["r_emailaddress", "r_liteprofile"],
        },
      async (accessToken, refreshToken, profile, done) => {
        try {
          // Check if user already exists by LinkedIn ID or email
          let user = await userService.findByLinkedInId(profile.id);
          if (!user) {
            user = await userService.findByEmail(profile.emails[0].value);
          }

          if (user) {
            // Update user if needed
            if (!user.linkedinId) {
              await userService.updateUser(user._id, { linkedinId: profile.id });
              user.linkedinId = profile.id;
            }
            return done(null, user);
          }

          // Create new user
          const userData = {
            email: profile.emails[0].value,
            profileComplete: false,
            isVerified: false,
            canPost: false
          };

          const newUser = await userService.createUser(userData);
          newUser._justCreated = true; // callback adds new=1 so the client fires GA sign_up
          return done(null, newUser);
        } catch (error) {
          return done(error, false);
        }
      }
    )
    );
  }
};
