'use strict';

/**
 * „Најди странски работници" (Човечки ресурси). Every logged-in user can browse
 * and request a contact (no subscription gate). Admin routes are exported as
 * `admin` and mounted under /api/admin/foreign-workers.
 */

const express = require('express');
const { authenticateJWT } = require('../middleware/auth');
const c = require('../controllers/foreignWorkersController');

const router = express.Router();
router.use(authenticateJWT);
router.get('/', c.list);
router.post('/:id/request-contact', c.requestContact);

const admin = express.Router();
admin.use(authenticateJWT);
admin.use(c.requireAdmin);
admin.post('/import', c.adminImport);
admin.post('/:id/status', c.adminSetStatus);

module.exports = router;
module.exports.admin = admin;
