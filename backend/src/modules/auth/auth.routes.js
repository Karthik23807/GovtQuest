const express = require('express');
const controller = require('./auth.controller');
const validate = require('../../middleware/validate');
const rateLimit = require('../../middleware/rate-limit');
const authenticate = require('../../middleware/authenticate');
const {
  signupSchema,
  verifyEmailSchema,
  resendOtpSchema,
  loginSchema,
  forgotPasswordSchema,
  verifyResetOtpSchema,
  resendResetOtpSchema,
  resetPasswordSchema,
} = require('./auth.validation');

const router = express.Router();

router.get('/csrf-token', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  code: 'CSRF_RATE_LIMITED',
  message: 'Too many token requests. Please try again later.',
}), controller.csrfToken);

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

router.get('/me', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  code: 'ME_RATE_LIMITED',
  message: 'Too many profile requests. Please try again later.',
}), authenticate, controller.me);

router.post('/logout', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  code: 'LOGOUT_RATE_LIMITED',
  message: 'Too many logout requests. Please try again later.',
}), controller.logout);

router.post('/forgot-password', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  code: 'PASSWORD_RESET_RATE_LIMITED',
  message: 'Too many password reset requests. Please try again later.',
}), validate(forgotPasswordSchema), controller.forgotPassword);

router.post('/verify-reset-otp', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  code: 'PASSWORD_RESET_VERIFY_RATE_LIMITED',
  message: 'Too many reset code attempts. Please try again later.',
}), validate(verifyResetOtpSchema), controller.verifyResetOtp);

router.post('/resend-reset-otp', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  code: 'PASSWORD_RESET_RESEND_RATE_LIMITED',
  message: 'Too many reset code requests. Please try again later.',
}), validate(resendResetOtpSchema), controller.resendResetOtp);

router.post('/reset-password', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  code: 'PASSWORD_RESET_SUBMIT_RATE_LIMITED',
  message: 'Too many password reset attempts. Please try again later.',
}), validate(resetPasswordSchema), controller.resetPassword);

module.exports = router;
