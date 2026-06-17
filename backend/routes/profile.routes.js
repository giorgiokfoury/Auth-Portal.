// Profile routes (protected).
const express = require('express');
const ctrl = require('../controllers/profile.controller');
const { requireAuth } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/', requireAuth, ctrl.getProfile);
router.put('/', requireAuth, ctrl.updateProfile);

module.exports = router;
