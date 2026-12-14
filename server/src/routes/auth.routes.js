const express = require('express');
const ctrl = require('../controllers/auth.controller');
const requireAuth = require('../middleware/auth');
const { validate, signupRules, loginRules } = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

router.post('/signup', signupRules, validate, asyncHandler(ctrl.signup));
router.post('/login', loginRules, validate, asyncHandler(ctrl.login));
router.get('/me', requireAuth, asyncHandler(ctrl.me));

module.exports = router;
