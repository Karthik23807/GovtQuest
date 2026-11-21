const asyncHandler = require('../../utils/async-handler');
const authService = require('./auth.service');

module.exports = {
  signup: asyncHandler(async (req, res) => {
    const result = await authService.signup(req.validated.body, { frontendUrl: req.get('origin') });
    res.status(201).json({ data: result });
  }),

  verifyEmail: asyncHandler(async (req, res) => {
    const result = await authService.verifyEmail(req.validated.body);
    res.status(200).json({ data: result });
  }),

  resendOtp: asyncHandler(async (req, res) => {
    const result = await authService.resendOtp(req.validated.body, { frontendUrl: req.get('origin') });
    res.status(200).json({ data: result });
  }),

  login: asyncHandler(async (req, res) => {
    const result = await authService.login(req.validated.body);
    res.status(200).json({ data: result });
  }),

  me: asyncHandler(async (req, res) => {
    const result = await authService.getCurrentUser(req.auth.userId);
    res.status(200).json({ data: result });
  }),

  forgotPassword: asyncHandler(async (req, res) => {
    const result = await authService.forgotPassword(req.validated.body);
    res.status(200).json({ data: result });
  }),

  verifyResetOtp: asyncHandler(async (req, res) => {
    const result = await authService.verifyResetOtp(req.validated.body);
    res.status(200).json({ data: result });
  }),

  resendResetOtp: asyncHandler(async (req, res) => {
    const result = await authService.resendResetOtp(req.validated.body);
    res.status(200).json({ data: result });
  }),

  resetPassword: asyncHandler(async (req, res) => {
    const result = await authService.resetPassword(req.validated.body);
    res.status(200).json({ data: result });
  }),
};
