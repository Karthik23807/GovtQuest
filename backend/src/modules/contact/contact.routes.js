const express = require('express');
const controller = require('./contact.controller');
const validate = require('../../middleware/validate');
const rateLimit = require('../../middleware/rate-limit');
const { contactSchema } = require('./contact.validation');

const router = express.Router();

router.post(
  '/',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    code: 'CONTACT_RATE_LIMITED',
    message: 'Too many contact submissions. Please try again later.',
  }),
  validate(contactSchema),
  controller.submit,
);

module.exports = router;
