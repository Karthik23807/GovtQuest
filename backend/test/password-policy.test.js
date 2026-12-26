const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test } = require('node:test');

const {
  signupSchema,
  verifyEmailSchema,
  resendOtpSchema,
  forgotPasswordSchema,
  verifyResetOtpSchema,
  resendResetOtpSchema,
  resetPasswordSchema,
  loginSchema,
} = require('../src/modules/auth/auth.validation');

async function loadFrontendValidators() {
  const validatorPath = path.resolve(__dirname, '../../frontend/src/lib/validators.js');
  return import(pathToFileURL(validatorPath).href);
}

test('frontend and backend password validation agree across boundary, unicode, space, and weak cases', async () => {
  const {
    signupSchema: feSignupSchema,
    resetPasswordSchema: feResetSchema,
    loginSchema: feLoginSchema,
  } = await loadFrontendValidators();

  const cases = [
    // { password, expectedValid, label }
    { password: '', expectedValid: false, label: 'empty' },
    { password: 'Ab1!xyz', expectedValid: false, label: '7 chars (below min 8)' },
    { password: 'Ab1!wxyz', expectedValid: true, label: '8 chars exact boundary' },
    { password: `${'A'.repeat(69)}b1!`, expectedValid: true, label: '72 ASCII bytes exact boundary' },
    { password: `${'A'.repeat(70)}b1!`, expectedValid: false, label: '73 ASCII bytes (exceeds bcrypt 72-byte limit)' },
    { password: 'A'.repeat(500), expectedValid: false, label: 'very long password' },
    { password: 'ab1!wxyz', expectedValid: false, label: 'missing uppercase' },
    { password: 'AB1!WXYZ', expectedValid: false, label: 'missing lowercase' },
    { password: 'Abc!wxyz', expectedValid: false, label: 'missing digit' },
    { password: 'Ab1wxyzz', expectedValid: false, label: 'missing special character' },
    { password: 'password', expectedValid: false, label: 'common weak password' },
    { password: '12345678', expectedValid: false, label: 'numeric weak password' },
    { password: '        ', expectedValid: false, label: 'spaces only' },
    { password: 'Pass 1!a', expectedValid: true, label: 'valid password containing space' },
    { password: 'Ab1!தமிழ்', expectedValid: true, label: 'unicode Tamil within 72 UTF-8 bytes' },
    { password: `Ab1!${'த'.repeat(23)}`, expectedValid: false, label: 'unicode Tamil exceeding 72 UTF-8 bytes (4 + 69 = 73 bytes)' },
    { password: `Ab1!${'🔒'.repeat(18)}`, expectedValid: false, label: '4-byte emoji exceeding 72 UTF-8 bytes' },
    { password: 'Ab1!wxyz\n', expectedValid: false, label: 'contains newline control character' },
    { password: 'Ab1!wxyz\0', expectedValid: false, label: 'contains NUL control character' },
  ];

  const validResetToken = 'a'.repeat(43);

  for (const testCase of cases) {
    const beSignup = signupSchema.safeParse({
      body: { name: 'Aspirant User', email: 'user@example.com', password: testCase.password },
    });
    const beReset = resetPasswordSchema.safeParse({
      body: { resetToken: validResetToken, password: testCase.password },
    });
    const feSignup = feSignupSchema.safeParse({
      name: 'Aspirant User',
      email: 'user@example.com',
      password: testCase.password,
      confirmPassword: testCase.password,
    });
    const feReset = feResetSchema.safeParse({
      password: testCase.password,
      confirmPassword: testCase.password,
    });

    assert.equal(beSignup.success, testCase.expectedValid, `backend signup mismatch for ${testCase.label}`);
    assert.equal(beReset.success, testCase.expectedValid, `backend reset mismatch for ${testCase.label}`);
    assert.equal(feSignup.success, testCase.expectedValid, `frontend signup mismatch for ${testCase.label}`);
    assert.equal(feReset.success, testCase.expectedValid, `frontend reset mismatch for ${testCase.label}`);

    if (!testCase.expectedValid) {
      const passwordIssues = beSignup.error.issues.filter((i) => i.path[1] === 'password');
      assert.ok(passwordIssues.length > 0, `expected password issue for ${testCase.label}`);
      assert.ok(passwordIssues[0].code, `expected structured error code for ${testCase.label}`);
    }
  }

  // Login must allow legacy/weak/over-72-byte non-empty passwords without complexity rejection.
  for (const legacyPassword of ['legacy', 'password', 'x'.repeat(80), '1234']) {
    const beLogin = loginSchema.safeParse({
      body: { email: 'legacy@example.com', password: legacyPassword },
    });
    const feLogin = feLoginSchema.safeParse({
      email: 'legacy@example.com',
      password: legacyPassword,
    });
    assert.equal(beLogin.success, true, `backend login should accept legacy password "${legacyPassword.slice(0, 10)}"`);
    assert.equal(feLogin.success, true, `frontend login should accept legacy password "${legacyPassword.slice(0, 10)}"`);
  }

  // Empty password on login must still fail.
  assert.equal(loginSchema.safeParse({ body: { email: 'legacy@example.com', password: '' } }).success, false);
  assert.equal(feLoginSchema.safeParse({ email: 'legacy@example.com', password: '' }).success, false);
});

test('strict email validation on signup rejects dot, delimiter, and control-char exploits while preserving legacy login/reset accounts', async () => {
  const {
    signupSchema: feSignupSchema,
    loginSchema: feLoginSchema,
    forgotPasswordSchema: feForgotSchema,
    contactSchema: feContactSchema,
  } = await loadFrontendValidators();

  const strictInvalidEmails = [
    'a..b@example.com',
    '..@example.com',
    '.a@example.com',
    'a.@example.com',
    'a@example..com',
    'a@.example.com',
    'a@example.com.',
    'a@-example.com',
    'a@example-.com',
    'a@b',
    'a@b.c',
    'a@1.2',
    'Display<a@b.com>',
    'a,b@c.com',
    'a;b@c.com',
    '"a"@b.com',
    'user\0@example.com',
    'user\r@example.com',
    'user\n@example.com',
    'user\t@example.com',
    'user\x1b@example.com',
    'user\x7f@example.com',
  ];

  for (const email of strictInvalidEmails) {
    assert.equal(
      signupSchema.safeParse({ body: { name: 'Aspirant', email, password: 'CorrectHorse1!' } }).success,
      false,
      `backend signup should reject "${JSON.stringify(email)}"`,
    );
    assert.equal(
      feSignupSchema.safeParse({
        name: 'Aspirant',
        email,
        password: 'CorrectHorse1!',
        confirmPassword: 'CorrectHorse1!',
      }).success,
      false,
      `frontend signup should reject "${JSON.stringify(email)}"`,
    );
    assert.equal(
      feContactSchema.safeParse({
        name: 'Aspirant',
        email,
        subject: 'Question',
        message: 'Valid length contact message.',
      }).success,
      false,
      `frontend contact should reject "${JSON.stringify(email)}"`,
    );
  }

  for (const validEmail of ['a@b.co', 'first.last+tag_1@sub.example.com', 'User123@Example.co.in']) {
    assert.equal(
      signupSchema.safeParse({ body: { name: 'Aspirant', email: validEmail, password: 'CorrectHorse1!' } }).success,
      true,
      `backend signup should accept "${validEmail}"`,
    );
    assert.equal(
      feSignupSchema.safeParse({
        name: 'Aspirant',
        email: validEmail,
        password: 'CorrectHorse1!',
        confirmPassword: 'CorrectHorse1!',
      }).success,
      true,
      `frontend signup should accept "${validEmail}"`,
    );
  }

  // Legacy accounts whose emails fail strict regex (dots/quotes/1-char TLD) stay usable on login/reset/OTP flows.
  for (const legacyEmail of ['legacy..user@example.com', '"quoted"@example.com', 'a@b.c']) {
    assert.equal(loginSchema.safeParse({ body: { email: legacyEmail, password: 'secret' } }).success, true);
    assert.equal(forgotPasswordSchema.safeParse({ body: { email: legacyEmail } }).success, true);
    assert.equal(resendResetOtpSchema.safeParse({ body: { email: legacyEmail } }).success, true);
    assert.equal(verifyResetOtpSchema.safeParse({ body: { email: legacyEmail, otp: '123456' } }).success, true);
    assert.equal(verifyEmailSchema.safeParse({ body: { email: legacyEmail, otp: '123456', password: 'secret' } }).success, true);
    assert.equal(resendOtpSchema.safeParse({ body: { email: legacyEmail, password: 'secret' } }).success, true);
    assert.equal(feLoginSchema.safeParse({ email: legacyEmail, password: 'secret' }).success, true);
    assert.equal(feForgotSchema.safeParse({ email: legacyEmail }).success, true);
  }

  // Control characters must still be rejected on ALL auth flows (even for legacy email shapes).
  for (const controlEmail of ['user\0@example.com', 'user\r@example.com', 'user\n@example.com', 'user\x1b@example.com', 'user\x7f@example.com']) {
    assert.equal(loginSchema.safeParse({ body: { email: controlEmail, password: 'secret' } }).success, false);
    assert.equal(forgotPasswordSchema.safeParse({ body: { email: controlEmail } }).success, false);
    assert.equal(verifyResetOtpSchema.safeParse({ body: { email: controlEmail, otp: '123456' } }).success, false);
    assert.equal(verifyEmailSchema.safeParse({ body: { email: controlEmail, otp: '123456', password: 'secret' } }).success, false);
    assert.equal(resendOtpSchema.safeParse({ body: { email: controlEmail, password: 'secret' } }).success, false);
    assert.equal(feLoginSchema.safeParse({ email: controlEmail, password: 'secret' }).success, false);
    assert.equal(feForgotSchema.safeParse({ email: controlEmail }).success, false);
  }

  // Signup name rejects control characters (including NUL, CR, LF, ESC).
  for (const badName of ['Arun\0Kumar', 'Arun\r\nKumar', 'Arun\nKumar', 'Arun\x1b[31m', 'Arun\tKumar']) {
    const res = signupSchema.safeParse({
      body: { name: badName, email: 'arun@example.com', password: 'CorrectHorse1!' },
    });
    assert.equal(res.success, false, `backend signup name should reject ${JSON.stringify(badName)}`);
    assert.equal(
      feSignupSchema.safeParse({
        name: badName,
        email: 'arun@example.com',
        password: 'CorrectHorse1!',
        confirmPassword: 'CorrectHorse1!',
      }).success,
      false,
      `frontend signup name should reject ${JSON.stringify(badName)}`,
    );
  }
});
