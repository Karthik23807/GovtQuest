/**
 * Single authoritative password policy for GovtQuest.
 * Any flow that sets a password (signup, password reset, future password change)
 * MUST validate against this policy.
 * Login MUST NOT enforce these complexity rules (only non-empty).
 */
const PASSWORD_POLICY = Object.freeze({
  MIN_LENGTH: 8,
  MAX_UTF8_BYTES: 72, // Protects bcrypt's 72-byte input truncation limit and avoids DoS.
});

// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;

function utf8ByteLength(value) {
  return Buffer.byteLength(value, 'utf8');
}

function getPasswordIssues(password) {
  const issues = [];
  if (typeof password !== 'string' || password.length === 0) {
    issues.push({
      code: 'PASSWORD_MIN_LENGTH',
      message: `Password must be at least ${PASSWORD_POLICY.MIN_LENGTH} characters.`,
    });
    return issues;
  }

  if (CONTROL_CHAR_RE.test(password)) {
    issues.push({
      code: 'PASSWORD_INVALID_CHARS',
      message: 'Password cannot contain control characters.',
    });
  }

  if (password.length < PASSWORD_POLICY.MIN_LENGTH) {
    issues.push({
      code: 'PASSWORD_MIN_LENGTH',
      message: `Password must be at least ${PASSWORD_POLICY.MIN_LENGTH} characters.`,
    });
  } else if (utf8ByteLength(password) > PASSWORD_POLICY.MAX_UTF8_BYTES) {
    issues.push({
      code: 'PASSWORD_MAX_BYTES',
      message: `Password must be ${PASSWORD_POLICY.MAX_UTF8_BYTES} bytes or fewer.`,
    });
  } else {
    if (!/[A-Z]/.test(password)) {
      issues.push({
        code: 'PASSWORD_UPPERCASE_REQUIRED',
        message: 'Add at least one uppercase letter.',
      });
    }
    if (!/[a-z]/.test(password)) {
      issues.push({
        code: 'PASSWORD_LOWERCASE_REQUIRED',
        message: 'Add at least one lowercase letter.',
      });
    }
    if (!/\d/.test(password)) {
      issues.push({
        code: 'PASSWORD_DIGIT_REQUIRED',
        message: 'Add at least one number.',
      });
    }
    if (!/[^\p{L}\p{N}\s]/u.test(password)) {
      issues.push({
        code: 'PASSWORD_SPECIAL_REQUIRED',
        message: 'Add at least one special character.',
      });
    }
  }

  return issues;
}

function isValidNewPassword(password) {
  return getPasswordIssues(password).length === 0;
}

module.exports = {
  PASSWORD_POLICY,
  getPasswordIssues,
  isValidNewPassword,
  utf8ByteLength,
};
