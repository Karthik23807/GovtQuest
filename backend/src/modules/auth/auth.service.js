const bcrypt = require('bcrypt');
const ApiError = require('../../utils/api-error');
const repository = require('./auth.repository');
const {
  generateOtp,
  generateResetAuthorizationToken,
  hashResetAuthorizationToken,
  signAccessToken,
  verifyAccessToken,
} = require('./auth.tokens');
const { sendVerificationEmail, sendPasswordResetOtp } = require('../../services/email.service');
const {
  OTP_TTL_MS,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_MS,
  OTP_RESEND_WINDOW_MS,
  OTP_MAX_RESENDS_PER_WINDOW,
  OTP_HASH_ROUNDS,
  PASSWORD_HASH_ROUNDS,
  PASSWORD_RESET_OTP_TTL_MS,
  PASSWORD_RESET_TOKEN_TTL_MS,
  PASSWORD_RESET_MAX_ATTEMPTS,
  PASSWORD_RESET_RESEND_COOLDOWN_MS,
  PASSWORD_RESET_RESEND_WINDOW_MS,
  PASSWORD_RESET_MAX_RESENDS_PER_WINDOW,
} = require('./auth.constants');

const PASSWORD_RESET_GENERIC_MESSAGE = 'If an account exists for that email, a password reset code has been sent.';
const INVALID_RESET_OTP_HASH = bcrypt.hashSync('000000', OTP_HASH_ROUNDS);
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('dummy-timing-guard', PASSWORD_HASH_ROUNDS);

async function rejectInvalidResetOtp(otp) {
  // Spend the same bcrypt comparison for unknown addresses and expired sessions.
  await bcrypt.compare(otp, INVALID_RESET_OTP_HASH);
  throw new ApiError(400, 'RESET_OTP_INVALID', 'The code is invalid or has expired. Request a new code to continue.');
}

function passwordResetResponse(now = new Date()) {
  return {
    message: PASSWORD_RESET_GENERIC_MESSAGE,
    expiresAt: new Date(now.getTime() + PASSWORD_RESET_OTP_TTL_MS).toISOString(),
    resendAvailableAt: new Date(now.getTime() + PASSWORD_RESET_RESEND_COOLDOWN_MS).toISOString(),
  };
}

function canSendPasswordResetOtp(session, now) {
  if (!session?.lastSentAt) return true;
  if (session.lastSentAt.getTime() + PASSWORD_RESET_RESEND_COOLDOWN_MS > now.getTime()) return false;

  const windowExpired = !session.resendWindowStartedAt
    || now.getTime() - session.resendWindowStartedAt.getTime() >= PASSWORD_RESET_RESEND_WINDOW_MS;
  const resends = windowExpired ? 0 : session.resends;
  return resends < PASSWORD_RESET_MAX_RESENDS_PER_WINDOW;
}

async function issuePasswordResetOtp(email, { allowCreate }) {
  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, OTP_HASH_ROUNDS);
  const now = new Date();
  const user = await repository.findUserByEmail(email);
  if (!user) return passwordResetResponse(now);

  const session = await repository.findPasswordResetSessionByUserId(user.id);
  if (!session && !allowCreate) return passwordResetResponse(now);
  if (session && !canSendPasswordResetOtp(session, now)) return passwordResetResponse(now);

  const windowExpired = !session?.resendWindowStartedAt
    || now.getTime() - session.resendWindowStartedAt.getTime() >= PASSWORD_RESET_RESEND_WINDOW_MS;
  const sessionData = {
    otpHash,
    otpExpiresAt: new Date(now.getTime() + PASSWORD_RESET_OTP_TTL_MS),
    otpAttempts: 0,
    resetTokenHash: null,
    resetTokenExpiresAt: null,
    lastSentAt: now,
    resends: session ? (windowExpired ? 0 : session.resends + 1) : 0,
    resendWindowStartedAt: session && !windowExpired ? session.resendWindowStartedAt : now,
  };

  if (session) {
    const claimed = await repository.updatePasswordResetSessionIfUnchanged(session, sessionData);
    if (!claimed) return passwordResetResponse(now);
  } else {
    try {
      await repository.createPasswordResetSession({ userId: user.id, ...sessionData });
    } catch (error) {
      // A concurrent request may have created this user's one reset session already.
      if (uniqueConstraintError(error)) return passwordResetResponse(now);
      throw error;
    }
  }

  // Start delivery without making the response time reveal account existence.
  // Delivery errors are intentionally not returned to the caller for the same reason.
  sendPasswordResetOtp({
    email: user.email,
    name: user.name,
    otp,
    expiresInMinutes: PASSWORD_RESET_OTP_TTL_MS / 60_000,
  }).catch((error) => {
    console.error('Password reset email delivery failed', {
      code: error?.code,
      name: error?.name,
      userId: user.id,
    });
  });

  return passwordResetResponse(now);
}

async function forgotPassword({ email }) {
  return issuePasswordResetOtp(email, { allowCreate: true });
}

async function resendResetOtp({ email }) {
  return issuePasswordResetOtp(email, { allowCreate: false });
}

async function verifyResetOtp({ email, otp }) {
  const user = await repository.findUserByEmail(email);
  const session = user ? await repository.findPasswordResetSessionByUserId(user.id) : null;
  if (!session?.otpHash || !session.otpExpiresAt) {
    await rejectInvalidResetOtp(otp);
  }

  const now = new Date();
  const matches = await bcrypt.compare(otp, session.otpHash);
  if (session.otpExpiresAt <= now) {
    await repository.clearExpiredPasswordResetOtp({ id: session.id, otpHash: session.otpHash, now });
    throw new ApiError(400, 'RESET_OTP_INVALID', 'The code is invalid or has expired. Request a new code to continue.');
  }

  if (session.otpAttempts >= PASSWORD_RESET_MAX_ATTEMPTS) {
    throw new ApiError(400, 'RESET_OTP_INVALID', 'The code is invalid or has expired. Request a new code to continue.');
  }

  if (!matches) {
    const attempts = session.otpAttempts + 1;
    const locked = attempts >= PASSWORD_RESET_MAX_ATTEMPTS;
    const updated = await repository.updatePasswordResetOtpIfCurrent({
      id: session.id,
      otpHash: session.otpHash,
      otpAttempts: session.otpAttempts,
      now,
      data: {
        otpAttempts: attempts,
        ...(locked ? { otpHash: null, otpExpiresAt: null } : {}),
      },
    });
    if (!updated) {
      throw new ApiError(400, 'RESET_OTP_INVALID', 'The code is invalid or has expired. Request a new code to continue.');
    }
    if (locked) {
      throw new ApiError(400, 'RESET_OTP_INVALID', 'The code is invalid or has expired. Request a new code to continue.');
    }
    throw new ApiError(400, 'RESET_OTP_INVALID', 'The code is invalid or has expired. Request a new code to continue.');
  }

  const resetAuthorizationToken = generateResetAuthorizationToken();
  const tokenExpiresAt = new Date(now.getTime() + PASSWORD_RESET_TOKEN_TTL_MS);
  const updated = await repository.updatePasswordResetOtpIfCurrent({
    id: session.id,
    otpHash: session.otpHash,
    otpAttempts: session.otpAttempts,
    now,
    data: {
      otpHash: null,
      otpExpiresAt: null,
      otpAttempts: 0,
      resetTokenHash: hashResetAuthorizationToken(resetAuthorizationToken),
      resetTokenExpiresAt: tokenExpiresAt,
    },
  });
  if (!updated) {
    throw new ApiError(400, 'RESET_OTP_INVALID', 'The code is invalid or has expired. Request a new code to continue.');
  }

  return { resetAuthorizationToken, expiresAt: tokenExpiresAt.toISOString() };
}

async function resetPassword({ resetToken, password }) {
  const resetTokenHash = hashResetAuthorizationToken(resetToken);
  const session = await repository.findPasswordResetSessionByTokenHash(resetTokenHash);
  if (!session) {
    throw new ApiError(401, 'INVALID_RESET_AUTHORIZATION', 'Your password reset session is invalid. Request a new code.');
  }

  const now = new Date();
  if (!session.resetTokenExpiresAt || session.resetTokenExpiresAt <= now) {
    if (session.resetTokenExpiresAt) {
      await repository.clearExpiredPasswordResetToken({ id: session.id, resetTokenHash, now });
    }
    throw new ApiError(401, 'RESET_AUTHORIZATION_EXPIRED', 'Your password reset session has expired. Request a new code.');
  }

  const passwordHash = await bcrypt.hash(password, PASSWORD_HASH_ROUNDS);
  const consumed = await repository.consumePasswordResetToken({
    id: session.id,
    userId: session.userId,
    resetTokenHash,
    now,
    passwordHash,
  });
  if (!consumed) {
    throw new ApiError(401, 'INVALID_RESET_AUTHORIZATION', 'Your password reset session is invalid. Request a new code.');
  }

  return { message: 'Your password has been reset successfully.' };
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, isEmailVerified: user.isEmailVerified };
}

function uniqueConstraintError(error) {
  return error && error.code === 'P2002';
}

async function deliverCode(user, otp, frontendUrl, { resetResendTracking = false, rollbackData = null } = {}) {
  try {
    await sendVerificationEmail({
      email: user.email,
      name: user.name,
      otp,
      expiresInMinutes: OTP_TTL_MS / 60_000,
      frontendUrl,
    });
    return true;
  } catch (error) {
    console.error('Verification email delivery failed', {
      code: error?.code,
      name: error?.name,
      userId: user.id,
    });
    if (rollbackData) {
      await repository.updateUser(user.id, rollbackData);
    } else if (resetResendTracking) {
      // Keep newly created accounts recoverable if SMTP is not configured or is temporarily down.
      await repository.updateUser(user.id, {
        emailVerificationLastSentAt: null,
        emailVerificationResendWindowStartedAt: null,
        emailVerificationResends: 0,
      });
    }
    return false;
  }
}

async function signup({ name, email, password }, { frontendUrl } = {}) {
  if (await repository.findUserByEmail(email)) {
    throw new ApiError(409, 'EMAIL_ALREADY_REGISTERED', 'An account with this email already exists.');
  }

  const now = new Date();
  const otp = generateOtp();
  const [passwordHash, otpHash] = await Promise.all([
    bcrypt.hash(password, PASSWORD_HASH_ROUNDS),
    bcrypt.hash(otp, OTP_HASH_ROUNDS),
  ]);

  let user;
  try {
    user = await repository.createUser({
      name,
      email,
      password: passwordHash,
      isEmailVerified: false,
      emailVerificationOtp: otpHash,
      emailVerificationExpiresAt: new Date(now.getTime() + OTP_TTL_MS),
      emailVerificationAttempts: 0,
      emailVerificationLastSentAt: now,
      emailVerificationResends: 0,
      emailVerificationResendWindowStartedAt: now,
    });
  } catch (error) {
    if (uniqueConstraintError(error)) {
      throw new ApiError(409, 'EMAIL_ALREADY_REGISTERED', 'An account with this email already exists.');
    }
    throw error;
  }

  const emailSent = await deliverCode(user, otp, frontendUrl, { resetResendTracking: true });
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);
  return {
    email: user.email,
    expiresAt: expiresAt.toISOString(),
    resendAvailableAt: emailSent ? new Date(now.getTime() + OTP_RESEND_COOLDOWN_MS).toISOString() : new Date().toISOString(),
    emailSent,
  };
}

async function verifyEmail({ email, otp }) {
  const user = await repository.findUserByEmail(email);
  if (!user || user.isEmailVerified) {
    await bcrypt.compare(otp, INVALID_RESET_OTP_HASH);
    throw new ApiError(400, 'INVALID_VERIFICATION', 'This verification code is invalid or has expired.');
  }

  const now = new Date();
  if (user.emailVerificationAttempts >= OTP_MAX_ATTEMPTS && !user.emailVerificationOtp) {
    await bcrypt.compare(otp, INVALID_RESET_OTP_HASH);
    throw new ApiError(429, 'OTP_ATTEMPTS_EXCEEDED', 'Too many incorrect codes. Request a new verification code.');
  }

  if (!user.emailVerificationOtp || !user.emailVerificationExpiresAt
      || user.emailVerificationExpiresAt <= now) {
    await bcrypt.compare(otp, INVALID_RESET_OTP_HASH);
    if (user.emailVerificationOtp) {
      await repository.updateUser(user.id, {
        emailVerificationOtp: null,
        emailVerificationExpiresAt: null,
        emailVerificationAttempts: 0,
      });
    }
    throw new ApiError(400, 'OTP_EXPIRED', 'This code has expired. Request a new verification code.');
  }

  if (user.emailVerificationAttempts >= OTP_MAX_ATTEMPTS) {
    throw new ApiError(429, 'OTP_ATTEMPTS_EXCEEDED', 'Too many incorrect codes. Request a new verification code.');
  }

  const matches = await bcrypt.compare(otp, user.emailVerificationOtp);
  if (!matches) {
    const attempts = user.emailVerificationAttempts + 1;
    const locked = attempts >= OTP_MAX_ATTEMPTS;
    const updated = await repository.updateEmailVerificationIfCurrent({
      id: user.id,
      emailVerificationOtp: user.emailVerificationOtp,
      emailVerificationAttempts: user.emailVerificationAttempts,
      now,
      data: {
        emailVerificationAttempts: attempts,
        ...(locked ? { emailVerificationOtp: null, emailVerificationExpiresAt: null } : {}),
      },
    });
    if (!updated) {
      throw new ApiError(400, 'INVALID_VERIFICATION', 'This verification code is invalid or has expired.');
    }
    if (locked) {
      throw new ApiError(429, 'OTP_ATTEMPTS_EXCEEDED', 'Too many incorrect codes. Request a new verification code.');
    }
    throw new ApiError(400, 'INVALID_OTP', 'The verification code is incorrect. Please try again.');
  }

  const verified = await repository.updateEmailVerificationIfCurrent({
    id: user.id,
    emailVerificationOtp: user.emailVerificationOtp,
    emailVerificationAttempts: user.emailVerificationAttempts,
    now,
    data: {
      isEmailVerified: true,
      emailVerificationOtp: null,
      emailVerificationExpiresAt: null,
      emailVerificationAttempts: 0,
      emailVerificationLastSentAt: null,
      emailVerificationResends: 0,
      emailVerificationResendWindowStartedAt: null,
    },
  });
  if (!verified) {
    throw new ApiError(400, 'INVALID_VERIFICATION', 'This verification code is invalid or has expired.');
  }

  return { message: 'Email verified successfully.' };
}

async function resendOtp({ email }, { frontendUrl } = {}) {
  const user = await repository.findUserByEmail(email);
  // Avoid exposing whether an email belongs to an account.
  if (!user || user.isEmailVerified) return { message: 'If the account needs verification, a new code will be sent.' };

  const now = new Date();
  if (user.emailVerificationLastSentAt) {
    const availableAt = new Date(user.emailVerificationLastSentAt.getTime() + OTP_RESEND_COOLDOWN_MS);
    if (availableAt > now) {
      const retryAfterSeconds = Math.max(1, Math.ceil((availableAt.getTime() - now.getTime()) / 1000));
      throw new ApiError(429, 'OTP_RESEND_COOLDOWN', 'Please wait before requesting another code.', { retryAfterSeconds });
    }
  }

  const windowExpired = !user.emailVerificationResendWindowStartedAt
    || now.getTime() - user.emailVerificationResendWindowStartedAt.getTime() >= OTP_RESEND_WINDOW_MS;
  const resendCount = windowExpired ? 0 : user.emailVerificationResends;
  if (resendCount >= OTP_MAX_RESENDS_PER_WINDOW) {
    const retryAt = new Date(user.emailVerificationResendWindowStartedAt.getTime() + OTP_RESEND_WINDOW_MS);
    const retryAfterSeconds = Math.max(1, Math.ceil((retryAt.getTime() - now.getTime()) / 1000));
    throw new ApiError(429, 'OTP_RESEND_LIMIT', 'You have requested too many codes. Try again later.', { retryAfterSeconds });
  }

  const rollbackData = {
    emailVerificationOtp: user.emailVerificationOtp,
    emailVerificationExpiresAt: user.emailVerificationExpiresAt,
    emailVerificationAttempts: user.emailVerificationAttempts,
    emailVerificationLastSentAt: user.emailVerificationLastSentAt,
    emailVerificationResends: resendCount,
    emailVerificationResendWindowStartedAt: windowExpired ? null : user.emailVerificationResendWindowStartedAt,
  };

  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, OTP_HASH_ROUNDS);
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);
  const claimed = await repository.updateEmailVerificationResendIfCurrent({
    id: user.id,
    emailVerificationLastSentAt: user.emailVerificationLastSentAt,
    emailVerificationResends: user.emailVerificationResends,
    data: {
      emailVerificationOtp: otpHash,
      emailVerificationExpiresAt: expiresAt,
      emailVerificationAttempts: 0,
      emailVerificationLastSentAt: now,
      emailVerificationResends: resendCount + 1,
      emailVerificationResendWindowStartedAt: windowExpired ? now : user.emailVerificationResendWindowStartedAt,
    },
  });
  if (!claimed) {
    throw new ApiError(429, 'OTP_RESEND_COOLDOWN', 'Please wait before requesting another code.');
  }

  const sent = await deliverCode(user, otp, frontendUrl, { rollbackData });
  if (!sent) {
    throw new ApiError(503, 'EMAIL_DELIVERY_FAILED', 'We could not send the verification email. Please try again.');
  }
  return {
    message: 'A new verification code has been sent.',
    expiresAt: expiresAt.toISOString(),
    resendAvailableAt: new Date(now.getTime() + OTP_RESEND_COOLDOWN_MS).toISOString(),
  };
}

async function login({ email, password, remember = false }) {
  const user = await repository.findUserByEmail(email);
  const passwordMatches = await bcrypt.compare(password, user ? user.password : DUMMY_PASSWORD_HASH);
  if (!user || !passwordMatches) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }
  if (!user.isEmailVerified) {
    throw new ApiError(403, 'EMAIL_NOT_VERIFIED', 'Verify your email before logging in.');
  }

  const { token, maxAgeMs } = signAccessToken(user, { remember: Boolean(remember) });
  return {
    token,
    maxAgeMs,
    remember: Boolean(remember),
    user: publicUser(user),
  };
}

async function getCurrentUser(userId) {
  const user = await repository.findUserById(userId);
  if (!user || !user.isEmailVerified) {
    throw new ApiError(401, 'INVALID_TOKEN', 'Your session is invalid or has expired.');
  }
  return publicUser(user);
}

async function logoutFromToken(token) {
  if (!token) {
    return { message: 'Logged out successfully.' };
  }

  let claims;
  try {
    claims = verifyAccessToken(token);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 503) {
      throw error;
    }
    return { message: 'Logged out successfully.' };
  }

  try {
    const user = await repository.findUserAuthById(claims.userId);
    if (user && user.isEmailVerified && claims.tokenVersion === user.tokenVersion) {
      await repository.incrementTokenVersion(user.id);
    }
  } catch (error) {
    if (error?.code !== 'P2023') {
      throw error;
    }
  }

  return { message: 'Logged out successfully.' };
}

module.exports = {
  signup,
  verifyEmail,
  resendOtp,
  login,
  getCurrentUser,
  logoutFromToken,
  forgotPassword,
  verifyResetOtp,
  resendResetOtp,
  resetPassword,
};
