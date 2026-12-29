const prisma = require('../../database/prisma');

const MAX_LOGIN_RESERVATION_ATTEMPTS = 8;

function computeLoginDelayMs(attemptCount, { freeAttempts, baseDelayMs, maxDelayMs }) {
  if (attemptCount <= freeAttempts) return 0;
  const exponent = attemptCount - freeAttempts - 1;
  return Math.min(maxDelayMs, baseDelayMs * (2 ** exponent));
}

module.exports = {
  createUser(data) {
    return prisma.user.create({ data });
  },
  findUserByEmail(email) {
    return prisma.user.findUnique({ where: { email } });
  },
  findUserById(id) {
    return prisma.user.findUnique({ where: { id } });
  },
  findUserAuthById(id) {
    return prisma.user.findUnique({
      where: { id },
      select: { id: true, isEmailVerified: true, tokenVersion: true, role: true },
    });
  },
  promoteVerifiedUserToAdmin(email) {
    return prisma.user.updateMany({
      where: { email, isEmailVerified: true },
      data: {
        role: 'ADMIN',
        tokenVersion: { increment: 1 },
      },
    });
  },
  incrementTokenVersion(id) {
    return prisma.user.update({
      where: { id },
      data: { tokenVersion: { increment: 1 } },
      select: { id: true, tokenVersion: true },
    });
  },
  async reserveLoginAttempt(email, {
    now = new Date(),
    freeAttempts,
    baseDelayMs,
    maxDelayMs,
    failureWindowMs,
  }) {
    for (let attempt = 0; attempt < MAX_LOGIN_RESERVATION_ATTEMPTS; attempt += 1) {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return { status: 'NOT_FOUND', user: null };
      }

      if (user.loginDelayedUntil && user.loginDelayedUntil > now) {
        return { status: 'DELAYED', user };
      }

      const streakExpired = !user.lastFailedLoginAt
        || now.getTime() - user.lastFailedLoginAt.getTime() >= failureWindowMs;
      const nextAttempts = (streakExpired ? 0 : user.failedLoginAttempts) + 1;
      const delayMs = computeLoginDelayMs(nextAttempts, { freeAttempts, baseDelayMs, maxDelayMs });
      const nextDelayedUntil = delayMs > 0 ? new Date(now.getTime() + delayMs) : null;

      const claimed = await prisma.user.updateMany({
        where: {
          id: user.id,
          failedLoginAttempts: user.failedLoginAttempts,
          lastFailedLoginAt: user.lastFailedLoginAt,
          loginDelayedUntil: user.loginDelayedUntil,
        },
        data: {
          failedLoginAttempts: nextAttempts,
          lastFailedLoginAt: now,
          loginDelayedUntil: nextDelayedUntil,
        },
      });

      if (claimed.count === 1) {
        return {
          status: 'RESERVED',
          user,
          reservedFailedLoginAttempts: nextAttempts,
          reservedLastFailedLoginAt: now,
        };
      }
    }

    // Fail closed if extreme CAS contention persists so no unchecked guess slips through.
    return { status: 'DELAYED', user: null };
  },
  async resetFailedLoginAttemptsIfCurrent({
    id,
    expectedFailedLoginAttempts,
    expectedLastFailedLoginAt,
  }) {
    const result = await prisma.user.updateMany({
      where: {
        id,
        failedLoginAttempts: expectedFailedLoginAttempts,
        lastFailedLoginAt: expectedLastFailedLoginAt,
      },
      data: {
        failedLoginAttempts: 0,
        lastFailedLoginAt: null,
        loginDelayedUntil: null,
      },
    });
    return result.count === 1;
  },
  updateUser(id, data) {
    return prisma.user.update({ where: { id }, data });
  },
  async reclaimUnverifiedSignupIfCurrent({
    id,
    expectedOtp,
    expectedExpiresAt,
    expectedAttempts,
    expectedLastSentAt,
    expectedResends,
    now,
    otpTtlCutoff,
    maxAttempts,
    data,
  }) {
    const result = await prisma.user.updateMany({
      where: {
        id,
        isEmailVerified: false,
        emailVerificationOtp: expectedOtp,
        emailVerificationExpiresAt: expectedExpiresAt,
        emailVerificationAttempts: expectedAttempts,
        emailVerificationLastSentAt: expectedLastSentAt,
        emailVerificationResends: expectedResends,
        OR: [
          { emailVerificationExpiresAt: { lte: now } },
          {
            emailVerificationExpiresAt: null,
            emailVerificationAttempts: { lt: maxAttempts },
          },
          {
            emailVerificationExpiresAt: null,
            emailVerificationLastSentAt: null,
          },
          {
            emailVerificationExpiresAt: null,
            emailVerificationLastSentAt: { lte: otpTtlCutoff },
          },
        ],
      },
      data,
    });
    return result.count === 1;
  },
  async clearExpiredEmailVerificationOtp({ id, password, emailVerificationOtp, now }) {
    const result = await prisma.user.updateMany({
      where: {
        id,
        isEmailVerified: false,
        password,
        emailVerificationOtp,
        emailVerificationExpiresAt: { lte: now },
      },
      data: {
        emailVerificationOtp: null,
        emailVerificationExpiresAt: null,
        emailVerificationAttempts: 0,
      },
    });
    return result.count === 1;
  },
  async updateEmailVerificationIfCurrent({
    id,
    password,
    emailVerificationOtp,
    emailVerificationAttempts,
    now,
    data,
  }) {
    const result = await prisma.user.updateMany({
      where: {
        id,
        isEmailVerified: false,
        password,
        emailVerificationOtp,
        emailVerificationAttempts,
        emailVerificationExpiresAt: { gt: now },
      },
      data,
    });
    return result.count === 1;
  },
  async updateEmailVerificationResendIfCurrent({
    id,
    password,
    emailVerificationLastSentAt,
    emailVerificationResends,
    data,
  }) {
    const result = await prisma.user.updateMany({
      where: {
        id,
        isEmailVerified: false,
        password,
        emailVerificationLastSentAt,
        emailVerificationResends,
      },
      data,
    });
    return result.count === 1;
  },
  async rollbackEmailVerificationSendIfCurrent({
    id,
    password,
    expectedLastSentAt,
    data,
  }) {
    const result = await prisma.user.updateMany({
      where: {
        id,
        isEmailVerified: false,
        password,
        emailVerificationLastSentAt: expectedLastSentAt,
      },
      data,
    });
    return result.count === 1;
  },
  findPasswordResetSessionByUserId(userId) {
    return prisma.passwordResetSession.findUnique({ where: { userId } });
  },
  createPasswordResetSession(data) {
    return prisma.passwordResetSession.create({ data });
  },
  async updatePasswordResetSessionIfUnchanged(session, data) {
    const result = await prisma.passwordResetSession.updateMany({
      where: {
        id: session.id,
        otpHash: session.otpHash,
        otpExpiresAt: session.otpExpiresAt,
        otpAttempts: session.otpAttempts,
        lastSentAt: session.lastSentAt,
        resends: session.resends,
        resendWindowStartedAt: session.resendWindowStartedAt,
        resetTokenHash: session.resetTokenHash,
        resetTokenExpiresAt: session.resetTokenExpiresAt,
      },
      data,
    });
    return result.count === 1;
  },
  async updatePasswordResetOtpIfCurrent({ id, otpHash, otpAttempts, now, data }) {
    const result = await prisma.passwordResetSession.updateMany({
      where: {
        id,
        otpHash,
        otpAttempts,
        otpExpiresAt: { gt: now },
      },
      data,
    });
    return result.count === 1;
  },
  clearExpiredPasswordResetOtp({ id, otpHash, now }) {
    return prisma.passwordResetSession.updateMany({
      where: { id, otpHash, otpExpiresAt: { lte: now } },
      data: { otpHash: null, otpExpiresAt: null, otpAttempts: 0 },
    });
  },
  findPasswordResetSessionByTokenHash(resetTokenHash) {
    return prisma.passwordResetSession.findUnique({ where: { resetTokenHash } });
  },
  clearExpiredPasswordResetToken({ id, resetTokenHash, now }) {
    return prisma.passwordResetSession.updateMany({
      where: { id, resetTokenHash, resetTokenExpiresAt: { lte: now } },
      data: { resetTokenHash: null, resetTokenExpiresAt: null },
    });
  },
  consumePasswordResetToken({ id, userId, resetTokenHash, now, passwordHash }) {
    return prisma.$transaction(async (transaction) => {
      const consumed = await transaction.passwordResetSession.deleteMany({
        where: {
          id,
          userId,
          resetTokenHash,
          resetTokenExpiresAt: { gt: now },
        },
      });
      if (consumed.count !== 1) return false;

      await transaction.user.update({
        where: { id: userId },
        data: {
          password: passwordHash,
          passwordResetToken: null,
          passwordResetExpires: null,
          failedLoginAttempts: 0,
          lastFailedLoginAt: null,
          loginDelayedUntil: null,
          tokenVersion: { increment: 1 },
        },
      });
      return true;
    });
  },
};
