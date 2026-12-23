const prisma = require('../../database/prisma');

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
      select: { id: true, isEmailVerified: true, tokenVersion: true },
    });
  },
  incrementTokenVersion(id) {
    return prisma.user.update({
      where: { id },
      data: { tokenVersion: { increment: 1 } },
      select: { id: true, tokenVersion: true },
    });
  },
  updateUser(id, data) {
    return prisma.user.update({ where: { id }, data });
  },
  async updateEmailVerificationIfCurrent({ id, emailVerificationOtp, emailVerificationAttempts, now, data }) {
    const result = await prisma.user.updateMany({
      where: {
        id,
        isEmailVerified: false,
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
    emailVerificationLastSentAt,
    emailVerificationResends,
    data,
  }) {
    const result = await prisma.user.updateMany({
      where: {
        id,
        isEmailVerified: false,
        emailVerificationLastSentAt,
        emailVerificationResends,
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
          tokenVersion: { increment: 1 },
        },
      });
      return true;
    });
  },
};
