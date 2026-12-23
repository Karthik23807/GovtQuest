const {
  PASSWORD_POLICY,
  getPasswordIssues,
  isValidNewPassword,
} = require('./password-policy');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function makeSchema(validateBody) {
  return {
    safeParse(input) {
      const rawBody = input?.body && typeof input.body === 'object' && !Array.isArray(input.body)
        ? input.body
        : {};
      const result = validateBody(rawBody);
      if (result.issues.length) {
        return { success: false, error: { issues: result.issues } };
      }
      return { success: true, data: { ...input, body: result.body } };
    },
  };
}

function issue(path, code, message) {
  return { path: ['body', path], code, message };
}

function validateEmail(value, issues) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    issues.push(issue('email', 'EMAIL_INVALID', 'Enter a valid email address.'));
  }
  return email;
}

function validateNewPassword(password, issues) {
  for (const passwordIssue of getPasswordIssues(password)) {
    issues.push(issue('password', passwordIssue.code, passwordIssue.message));
  }
}

const signupSchema = makeSchema((body) => {
  const issues = [];
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = validateEmail(body.email, issues);
  const password = typeof body.password === 'string' ? body.password : '';

  if (name.length < 2 || name.length > 100) {
    issues.push(issue('name', 'NAME_LENGTH', 'Name must be between 2 and 100 characters.'));
  }
  validateNewPassword(password, issues);
  return { body: { name, email, password }, issues };
});

const verifyEmailSchema = makeSchema((body) => {
  const issues = [];
  const email = validateEmail(body.email, issues);
  const otp = typeof body.otp === 'string' ? body.otp.trim() : '';
  if (!/^\d{6}$/.test(otp)) {
    issues.push(issue('otp', 'OTP_INVALID_FORMAT', 'Enter the six-digit verification code.'));
  }
  return { body: { email, otp }, issues };
});

const resendOtpSchema = makeSchema((body) => {
  const issues = [];
  const email = validateEmail(body.email, issues);
  return { body: { email }, issues };
});

const loginSchema = makeSchema((body) => {
  const issues = [];
  const email = validateEmail(body.email, issues);
  const password = typeof body.password === 'string' ? body.password : '';
  const remember = body.remember === undefined ? false : body.remember;
  // Login must not enforce complexity or max-length rules so legacy passwords are never locked out.
  if (!password) {
    issues.push(issue('password', 'PASSWORD_REQUIRED', 'Password is required.'));
  }
  if (typeof remember !== 'boolean') {
    issues.push(issue('remember', 'INVALID_INPUT', 'Remember me must be true or false.'));
  }
  return { body: { email, password, remember: Boolean(remember) }, issues };
});

const forgotPasswordSchema = makeSchema((body) => {
  const issues = [];
  const email = validateEmail(body.email, issues);
  return { body: { email }, issues };
});

const verifyResetOtpSchema = makeSchema((body) => {
  const issues = [];
  const email = validateEmail(body.email, issues);
  const otp = typeof body.otp === 'string' ? body.otp.trim() : '';
  if (!/^\d{6}$/.test(otp)) {
    issues.push(issue('otp', 'OTP_INVALID_FORMAT', 'Enter the six-digit reset code.'));
  }
  return { body: { email, otp }, issues };
});

const resendResetOtpSchema = forgotPasswordSchema;

const resetPasswordSchema = makeSchema((body) => {
  const issues = [];
  const resetToken = typeof body.resetToken === 'string' ? body.resetToken.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(resetToken)) {
    issues.push(issue('resetToken', 'RESET_TOKEN_INVALID', 'Verify your email before resetting the password.'));
  }
  validateNewPassword(password, issues);
  return { body: { resetToken, password }, issues };
});

module.exports = {
  PASSWORD_POLICY,
  signupSchema,
  verifyEmailSchema,
  resendOtpSchema,
  loginSchema,
  forgotPasswordSchema,
  verifyResetOtpSchema,
  resendResetOtpSchema,
  resetPasswordSchema,
  validResetPassword: isValidNewPassword,
};
