const express = require('express');
const ctrl = require('../controllers/application.controller');
const requireAuth = require('../middleware/auth');
const { validate, applicationRules, idRule, listRules } = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

// Every route below needs a valid JWT.
router.use(requireAuth);

router.get('/', listRules, validate, asyncHandler(ctrl.list));
router.get('/stats', asyncHandler(ctrl.stats)); // must come before /:id
router.get('/:id', idRule, validate, asyncHandler(ctrl.getOne));
router.post('/', applicationRules, validate, asyncHandler(ctrl.create));
router.put('/:id', idRule, applicationRules, validate, asyncHandler(ctrl.update));
router.delete('/:id', idRule, validate, asyncHandler(ctrl.remove));

module.exports = router;
