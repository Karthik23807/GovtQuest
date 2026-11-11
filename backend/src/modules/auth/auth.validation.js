const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function makeSchema(validateBody) {
  return {
    safeParse(input) {
      const result = validateBody(input?.body || {});
      if (result.issues.length) {
        return { success: false, error: { issues: result.issues } };
      }
      return { success: true, data: { ...input, body: result.body } };
    },
  };
}

function issue(path, message) {
  return { path: ['body', path], message };
}

function validateEmail(value, issues) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    issues.push(issue('email', 'Enter a valid email address.'));
  }
  return email;
}

const signupSchema = makeSchema((body) => {
  const issues = [];
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = validateEmail(body.email, issues);
  const password = typeof body.password === 'string' ? body.password : '';

  if (name.length < 2 || name.length > 100) {
    issues.push(issue('name', 'Name must be between 2 and 100 characters.'));
  }
  if (password.length < 8) {
    issues.push(issue('password', 'Password must be at least 8 characters.'));
  } else if (Buffer.byteLength(password, 'utf8') > 72) {
    issues.push(issue('password', 'Password must be 72 bytes or fewer.'));
  }
  return { body: { name, email, password }, issues };
});

const verifyEmailSchema = makeSchema((body) => {
  const issues = [];
  const email = validateEmail(body.email, issues);
  const otp = typeof body.otp === 'string' ? body.otp.trim() : '';
  if (!/^\d{6}$/.test(otp)) issues.push(issue('otp', 'Enter the six-digit verification code.'));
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
  if (!password) issues.push(issue('password', 'Password is required.'));
  if (Buffer.byteLength(password, 'utf8') > 72) {
    issues.push(issue('password', 'Invalid email or password.'));
  }
  return { body: { email, password }, issues };
});

module.exports = { signupSchema, verifyEmailSchema, resendOtpSchema, loginSchema };
