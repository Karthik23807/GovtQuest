const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test } = require('node:test');

const {
  signupSchema,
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
