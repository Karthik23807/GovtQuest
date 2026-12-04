const { createHash } = require('node:crypto');
const ApiError = require('../../utils/api-error');
const repository = require('./contact.repository');
const { sendContactNotification } = require('../../services/email.service');

function hashIp(ip) {
  if (!ip) return null;
  return createHash('sha256').update(String(ip)).digest('hex');
}

async function submitContact({ name, email, subject, message, website }, { ip, userAgent } = {}) {
  // Honeypot trap: bots that fill the hidden field get a silent 200 response with no DB/email side effects.
  if (website) {
    return {
      accepted: true,
      honeypotTriggered: true,
      message: 'Thank you for reaching out. Your message has been received.',
    };
  }

  let savedRecord = null;
  try {
    savedRecord = await repository.createContactMessage({
      name,
      email,
      subject,
      message,
      status: 'RECEIVED',
      ipHash: hashIp(ip),
      userAgent: userAgent ? String(userAgent).slice(0, 256) : null,
    });
  } catch (error) {
    console.error('Contact message persistence failed', {
      code: error?.code,
      name: error?.name,
    });
  }

  try {
    await sendContactNotification({
      name,
      email,
      subject,
      message,
      messageId: savedRecord?.id || 'unpersisted',
    });

    if (savedRecord) {
      await repository.updateContactMessageStatus(savedRecord.id, 'EMAILED').catch((error) => {
        console.error('Failed to update contact message status', {
          code: error?.code,
          name: error?.name,
          contactMessageId: savedRecord.id,
        });
      });
    }
  } catch (error) {
    console.error('Contact notification email delivery failed', {
      code: error?.code,
      name: error?.name,
      contactMessageId: savedRecord?.id || null,
    });

    if (!savedRecord) {
      throw new ApiError(
        503,
        'CONTACT_DELIVERY_FAILED',
        'We could not send your message right now. Please try again later.',
      );
    }

    await repository.updateContactMessageStatus(savedRecord.id, 'EMAIL_FAILED').catch(() => {});
  }

  return {
    accepted: true,
    honeypotTriggered: false,
    message: 'Thank you for reaching out. Your message has been received.',
  };
}

module.exports = { submit: submitContact, submitContact };
