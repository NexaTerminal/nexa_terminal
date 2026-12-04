'use strict';

/**
 * Foreign-worker listings („Најди странски работници", Човечки ресурси).
 *
 * Source: worker / agency registrations on immigration.mk/…/work-in-north-macedonia,
 * delivered via Resend inbound (see foreignWorkerIngestService). Each registration is
 * auto-published as an anonymized listing that every logged-in user can browse.
 *
 * Lifecycle:  open ──(a company requests the contact; it is emailed to them)──▶ taken
 *             any  ──(admin hides)──▶ hidden ──(admin reopens)──▶ open
 *
 * Contact fields (name, organization, email, WhatsApp, licence, website) are stored
 * under `contact` and NEVER returned by the public view — only in the email sent to
 * the one company that claims the listing, and to the admin.
 */

const { ObjectId } = require('mongodb');
const { LISTING_STATUS } = require('../constants/foreignWorkerEnums');

const COLLECTION = 'foreign_worker_listings';

// Strip contact details a worker may have typed into free-text fields, so the
// listing can't be used to bypass the request-contact step.
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const URL_RE = /\b(?:https?:\/\/|www\.)\S+/gi;
const PHONE_RE = /\+?\d[\d\s().-]{6,}\d/g;
const HANDLE_RE = /(?:^|\s)@[A-Za-z0-9_.]{3,}/g;

function scrub(text, max = 1500) {
  return String(text || '')
    .replace(EMAIL_RE, '[контакт]')
    .replace(URL_RE, '[линк]')
    .replace(PHONE_RE, '[контакт]')
    .replace(HANDLE_RE, ' [контакт]')
    .trim()
    .slice(0, max);
}

const s = (v, max = 200) => String(v == null ? '' : v).trim().slice(0, max);

class ForeignWorkersService {
  constructor(db) {
    this.db = db;
    this.col = db.collection(COLLECTION);
  }

  async ensureIndexes() {
    if (ForeignWorkersService._indexed) return;
    await this.col.createIndex({ ref: 1 }, { unique: true });
    await this.col.createIndex({ messageId: 1 }, { unique: true, sparse: true });
    await this.col.createIndex({ status: 1, postedAt: -1 });
    await this.col.createIndex({ 'takenBy.userId': 1, takenAt: -1 });
    ForeignWorkersService._indexed = true;
  }

  static toObjectId(id) {
    try { return new ObjectId(String(id)); } catch { return null; }
  }

  /**
   * Insert one parsed registration. Duplicate ref/messageId → throws code 11000
   * (the caller treats it as already ingested).
   * @param {object} a - parsed application (option keys, see foreignWorkerEnums)
   * @param {object} meta - { messageId, postedAt, origin }
   */
  async createFromApplication(a, meta = {}) {
    await this.ensureIndexes();
    const now = new Date();
    const doc = {
      _id: new ObjectId(),
      ref: s(a.ref, 40),
      source: 'immigration.mk',
      origin: meta.origin || 'email_auto',
      // Omitted (not null) when absent: the sparse unique index skips missing fields only.
      ...(meta.messageId ? { messageId: String(meta.messageId) } : {}),
      // ── public (anonymized) ──
      applicantType: s(a.applicantType, 20),
      country: s(a.country, 80),
      location: s(a.location, 20),
      workersCount: s(a.workersCount, 10),
      sectors: Array.isArray(a.sectors) ? a.sectors.map((x) => s(x, 30)).filter(Boolean).slice(0, 13) : [],
      skills: scrub(a.skills, 1500),
      experience: s(a.experience, 10),
      ageRange: s(a.ageRange, 10),
      english: s(a.english, 10),
      otherLanguages: scrub(a.otherLanguages, 200),
      passport: s(a.passport, 10),
      availability: s(a.availability, 10),
      travelCosts: s(a.travelCosts, 20),
      accommodation: s(a.accommodation, 20),
      salary: scrub(a.salary, 80),
      workedAbroad: scrub(a.workedAbroad, 300),
      message: scrub(a.message, 1500),
      locale: ['en', 'mk', 'tr'].includes(a.locale) ? a.locale : 'en',
      // ── private ──
      contact: {
        name: s(a.name, 200),
        organization: s(a.organization, 200),
        licenseNo: s(a.licenseNo, 120),
        website: s(a.website, 200),
        email: s(a.email, 254),
        whatsapp: s(a.whatsapp, 40),
      },
      status: LISTING_STATUS.OPEN,
      postedAt: meta.postedAt instanceof Date && !isNaN(meta.postedAt) ? meta.postedAt : now,
      takenAt: null,
      takenBy: null,
      createdAt: now,
      updatedAt: now,
    };
    if (!doc.ref || !doc.contact.email) {
      const err = new Error('Registration is missing ref or email');
      err.code = 'INVALID_LISTING';
      throw err;
    }
    await this.col.insertOne(doc);
    return doc;
  }

  /** Public, anonymized shape. `viewer` decides the takenByMe flag + admin extras. */
  static publicView(doc, viewer) {
    const isAdmin = viewer?.role === 'admin';
    const viewerId = viewer?._id ? String(viewer._id) : null;
    const out = {
      _id: doc._id,
      ref: doc.ref,
      applicantType: doc.applicantType,
      country: doc.country,
      location: doc.location,
      workersCount: doc.workersCount,
      sectors: doc.sectors,
      skills: doc.skills,
      experience: doc.experience,
      ageRange: doc.ageRange,
      english: doc.english,
      otherLanguages: doc.otherLanguages,
      passport: doc.passport,
      availability: doc.availability,
      travelCosts: doc.travelCosts,
      accommodation: doc.accommodation,
      salary: doc.salary,
      workedAbroad: doc.workedAbroad,
      message: doc.message,
      status: doc.status,
      postedAt: doc.postedAt,
      takenAt: doc.takenAt,
      takenByMe: !!(viewerId && doc.takenBy?.userId && String(doc.takenBy.userId) === viewerId),
    };
    if (isAdmin) {
      out.contact = doc.contact;
      out.takenBy = doc.takenBy;
      out.origin = doc.origin;
    }
    return out;
  }

  /** Board: open + taken (newest first). Admin also sees hidden. */
  async list(viewer) {
    await this.ensureIndexes();
    const statuses = [LISTING_STATUS.OPEN, LISTING_STATUS.TAKEN];
    if (viewer?.role === 'admin') statuses.push(LISTING_STATUS.HIDDEN);
    const docs = await this.col
      .find({ status: { $in: statuses } })
      .sort({ postedAt: -1 })
      .limit(500)
      .toArray();
    return docs.map((d) => ForeignWorkersService.publicView(d, viewer));
  }

  /** How many listings this user has claimed in the last 24h (anti-hoarding). */
  async claimsInLastDay(userId) {
    const since = new Date(Date.now() - 24 * 3600 * 1000);
    return this.col.countDocuments({ 'takenBy.userId': ForeignWorkersService.toObjectId(userId), takenAt: { $gte: since } });
  }

  /**
   * Atomically claim an open listing for this user. Returns the full (private) doc
   * or null if it doesn't exist / is no longer open.
   */
  async claim(id, user, note) {
    const oid = ForeignWorkersService.toObjectId(id);
    if (!oid) return null;
    const now = new Date();
    const takenBy = {
      userId: ForeignWorkersService.toObjectId(user._id),
      email: s(user.email, 254),
      companyName: s(user.companyInfo?.companyName, 200),
      name: s(user.fullName || user.username, 200),
      note: s(note, 1000),
    };
    const res = await this.col.findOneAndUpdate(
      { _id: oid, status: LISTING_STATUS.OPEN },
      { $set: { status: LISTING_STATUS.TAKEN, takenAt: now, takenBy, updatedAt: now } },
      { returnDocument: 'after' }
    );
    // Driver v6 returns the doc; v4/v5 return { value }.
    return res && res.value !== undefined ? res.value : res;
  }

  /** Undo a claim (used when the contact email could not be delivered). */
  async releaseClaim(id, userId) {
    await this.col.updateOne(
      { _id: ForeignWorkersService.toObjectId(id), status: LISTING_STATUS.TAKEN, 'takenBy.userId': ForeignWorkersService.toObjectId(userId) },
      { $set: { status: LISTING_STATUS.OPEN, takenAt: null, takenBy: null, updatedAt: new Date() } }
    );
  }

  async findById(id) {
    const oid = ForeignWorkersService.toObjectId(id);
    return oid ? this.col.findOne({ _id: oid }) : null;
  }

  /** Admin: set status (open | hidden | taken). Reopening clears the claim. */
  async setStatus(id, status) {
    if (!Object.values(LISTING_STATUS).includes(status)) {
      const err = new Error('Invalid status'); err.code = 'INVALID_STATUS'; throw err;
    }
    const oid = ForeignWorkersService.toObjectId(id);
    if (!oid) return null;
    const $set = { status, updatedAt: new Date() };
    if (status === LISTING_STATUS.OPEN) { $set.takenAt = null; $set.takenBy = null; }
    const res = await this.col.findOneAndUpdate({ _id: oid }, { $set }, { returnDocument: 'after' });
    return res && res.value !== undefined ? res.value : res;
  }
}

ForeignWorkersService._indexed = false;
ForeignWorkersService.COLLECTION = COLLECTION;
ForeignWorkersService.scrub = scrub;

module.exports = ForeignWorkersService;
