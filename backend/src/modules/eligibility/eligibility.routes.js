const express = require('express');
const controller = require('./eligibility.controller');
const authenticate = require('../../middleware/authenticate');
const validate = require('../../middleware/validate');
const rateLimit = require('../../middleware/rate-limit');
const {
  eligibilityCheckSchema,
  postLookupParamsSchema,
} = require('./eligibility.validation');

const router = express.Router();

const readRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  code: 'ELIGIBILITY_RATE_LIMITED',
  message: 'Too many eligibility catalog requests. Please try again later.',
});

const checkRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  code: 'ELIGIBILITY_CHECK_RATE_LIMITED',
  message: 'Too many eligibility checks. Please try again later.',
});

router.use(authenticate);

router.get('/catalog', readRateLimit, controller.getCatalog);
router.get('/posts/:postId', readRateLimit, validate(postLookupParamsSchema), controller.getPostDetail);
router.post('/check', checkRateLimit, validate(eligibilityCheckSchema), controller.checkEligibility);

module.exports = router;
