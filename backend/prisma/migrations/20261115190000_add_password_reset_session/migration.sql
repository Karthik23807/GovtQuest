CREATE TABLE "PasswordResetSession" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "otpHash" TEXT,
    "otpExpiresAt" TIMESTAMP(3),
    "otpAttempts" INTEGER NOT NULL DEFAULT 0,
    "resetTokenHash" TEXT,
    "resetTokenExpiresAt" TIMESTAMP(3),
    "lastSentAt" TIMESTAMP(3),
    "resends" INTEGER NOT NULL DEFAULT 0,
    "resendWindowStartedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PasswordResetSession_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PasswordResetSession_userId_key" ON "PasswordResetSession"("userId");
CREATE UNIQUE INDEX "PasswordResetSession_resetTokenHash_key" ON "PasswordResetSession"("resetTokenHash");

ALTER TABLE "PasswordResetSession"
    ADD CONSTRAINT "PasswordResetSession_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PasswordResetSession" ENABLE ROW LEVEL SECURITY;
