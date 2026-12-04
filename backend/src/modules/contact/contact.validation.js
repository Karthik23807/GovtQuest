const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_FIELDS = new Set(['name', 'email', 'subject', 'message', 'website']);
const HEADER_BREAK_RE = /[\r\n]/;
// eslint-disable-next-line no-control-regex
const SINGLE_LINE_CONTROL_RE = /[\u0000-\u001F\u007F]/g;
// eslint-disable-next-line no-control-regex
const MULTILINE_CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

function issue(path, code, message) {
  return { path: ['body', path], code, message };
}

function sanitizeSingleLine(value) {
  return String(value).replace(SINGLE_LINE_CONTROL_RE, '').trim();
}

function sanitizeMessage(value) {
  return String(value)
    .replace(/\r\n/g, '\n')
    .replace(MULTILINE_CONTROL_RE, '')
    .trim();
}

const contactSchema = {
  safeParse(input) {
    const rawBody = input?.body && typeof input.body === 'object' && !Array.isArray(input.body)
      ? input.body
      : {};
    const issues = [];

    const unknownFields = Object.keys(rawBody).filter((key) => !ALLOWED_FIELDS.has(key));
    if (unknownFields.length > 0) {
      issues.push(issue(unknownFields[0], 'UNKNOWN_FIELD', 'Unexpected field in request body.'));
    }

    const rawName = typeof rawBody.name === 'string' ? rawBody.name : '';
    const rawEmail = typeof rawBody.email === 'string' ? rawBody.email : '';
    const rawSubject = typeof rawBody.subject === 'string' ? rawBody.subject : '';
    const rawMessage = typeof rawBody.message === 'string' ? rawBody.message : '';
    const rawWebsite = typeof rawBody.website === 'string' ? rawBody.website : '';

    if (HEADER_BREAK_RE.test(rawName)) {
      issues.push(issue('name', 'INVALID_INPUT', 'Name cannot contain line breaks.'));
    }
    if (HEADER_BREAK_RE.test(rawEmail)) {
      issues.push(issue('email', 'EMAIL_INVALID', 'Enter a valid email address.'));
    }
    if (HEADER_BREAK_RE.test(rawSubject)) {
      issues.push(issue('subject', 'INVALID_INPUT', 'Subject cannot contain line breaks.'));
    }

    const name = sanitizeSingleLine(rawName);
    const email = sanitizeSingleLine(rawEmail).toLowerCase();
    const subject = sanitizeSingleLine(rawSubject);
    const message = sanitizeMessage(rawMessage);
    const website = sanitizeSingleLine(rawWebsite).slice(0, 200);

    if (name.length < 2 || name.length > 100) {
      issues.push(issue('name', 'CONTACT_NAME_LENGTH', 'Name must be between 2 and 100 characters.'));
    }
    if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
      issues.push(issue('email', 'EMAIL_INVALID', 'Enter a valid email address.'));
    }
    if (subject.length < 2 || subject.length > 150) {
      issues.push(issue('subject', 'CONTACT_SUBJECT_LENGTH', 'Subject must be between 2 and 150 characters.'));
    }
    if (message.length < 10) {
      issues.push(issue('message', 'CONTACT_MESSAGE_MIN', 'Message must be at least 10 characters.'));
    } else if (message.length > 2000) {
      issues.push(issue('message', 'CONTACT_MESSAGE_MAX', 'Message must be 2000 characters or fewer.'));
    }

    if (issues.length > 0) {
      return { success: false, error: { issues } };
    }

    return {
      success: true,
      data: {
        ...input,
        body: { name, email, subject, message, website },
      },
    };
  },
};

module.exports = { contactSchema };
