const express = require('express');
const controller = require('./auth.controller');
const validate = require('../../middleware/validate');
const rateLimit = require('../../middleware/rate-limit');
const {
  signupSchema,
  verifyEmailSchema,
  resendOtpSchema,
  loginSchema,
} = require('./auth.validation');

const router = express.Router();

router.post('/signup', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  code: 'SIGNUP_RATE_LIMITED',
  message: 'Too many signup attempts. Please try again later.',
}), validate(signupSchema), controller.signup);

router.post('/verify-email', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  code: 'VERIFY_RATE_LIMITED',
  message: 'Too many verification attempts. Please try again later.',
}), validate(verifyEmailSchema), controller.verifyEmail);

router.post('/resend-otp', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  code: 'RESEND_RATE_LIMITED',
  message: 'Too many code requests. Please try again later.',
}), validate(resendOtpSchema), controller.resendOtp);

router.post('/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  code: 'LOGIN_RATE_LIMITED',
  message: 'Too many login attempts. Please try again later.',
}), validate(loginSchema), controller.login);

module.exports = router;
