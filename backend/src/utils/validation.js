// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;

// Legacy email check for existing accounts (login, password reset, OTP flows):
// rejects whitespace and ASCII control characters without locking out legacy formats.
const LEGACY_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Strict email check for new signups and contact submissions:
// forbids consecutive/leading/trailing dots in local & domain parts, RFC delimiters,
// whitespace, and control bytes, using escaped literal domain dots.
const STRICT_EMAIL_RE = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

function normalizeEmailInput(value) {
  if (typeof value !== 'string' || CONTROL_CHAR_RE.test(value)) {
    return null;
  }
  const normalized = value.trim().toLowerCase();
  if (!normalized || normalized.length > 254) {
    return null;
  }
  return normalized;
}

function isValidLegacyEmail(value) {
  const email = normalizeEmailInput(value);
  return Boolean(email && LEGACY_EMAIL_RE.test(email));
}

function isValidStrictEmail(value) {
  const email = normalizeEmailInput(value);
  if (!email || !STRICT_EMAIL_RE.test(email)) {
    return false;
  }
  const atIndex = email.indexOf('@');
  const local = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);
  if (!local || local.length > 64 || !domain) {
    return false;
  }
  const labels = domain.split('.');
  if (labels.length < 2) {
    return false;
  }
  for (const label of labels) {
    if (!label || label.length > 63 || label.startsWith('-') || label.endsWith('-')) {
      return false;
    }
  }
  const tld = labels[labels.length - 1];
  return tld.length >= 2 && !/^\d+$/.test(tld);
}

module.exports = {
  CONTROL_CHAR_RE,
  LEGACY_EMAIL_RE,
  STRICT_EMAIL_RE,
  normalizeEmailInput,
  isValidLegacyEmail,
  isValidStrictEmail,
};
