-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "RecordStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'USER';

-- CreateTable
CREATE TABLE "Exam" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "board" TEXT NOT NULL,
    "boardNameEn" TEXT NOT NULL,
    "boardNameTa" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameTa" TEXT NOT NULL,
    "descriptionEn" TEXT,
    "descriptionTa" TEXT,
    "dataAvailability" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "archivedAt" TIMESTAMP(3),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdById" UUID,
    "updatedById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Exam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruitmentNotification" (
    "id" UUID NOT NULL,
    "examId" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "titleTa" TEXT NOT NULL,
    "notificationNumber" TEXT,
    "notificationDate" TIMESTAMP(3),
    "notificationDateLabel" TEXT,
    "ageCalculationDate" TIMESTAMP(3),
    "officialSourceUrl" TEXT,
    "officialSourceLabel" TEXT,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "archivedAt" TIMESTAMP(3),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdById" UUID,
    "updatedById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecruitmentNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamPost" (
    "id" UUID NOT NULL,
    "notificationId" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "titleTa" TEXT NOT NULL,
    "educationalQualEn" TEXT,
    "educationalQualTa" TEXT,
    "minQualificationEn" TEXT,
    "minQualificationTa" TEXT,
    "eligibleCandidatesEn" TEXT,
    "eligibleCandidatesTa" TEXT,
    "physicalStandardsEn" TEXT,
    "physicalStandardsTa" TEXT,
    "otherConditionsEn" TEXT,
    "otherConditionsTa" TEXT,
    "officialPostUrl" TEXT,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "archivedAt" TIMESTAMP(3),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdById" UUID,
    "updatedById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EligibilityRule" (
    "id" UUID NOT NULL,
    "postId" UUID NOT NULL,
    "trackNameEn" TEXT,
    "trackNameTa" TEXT,
    "ageCalculationDateOverride" TIMESTAMP(3),
    "ageRuleStatus" TEXT NOT NULL DEFAULT 'NOT_SPECIFIED',
    "ageMin" INTEGER,
    "ageMaxGeneral" INTEGER,
    "hasNoUpperAgeLimit" BOOLEAN NOT NULL DEFAULT false,
    "categoryAgeRules" JSONB NOT NULL,
    "ageLimitEn" TEXT,
    "ageLimitTa" TEXT,
    "categoryRelaxationEn" TEXT,
    "categoryRelaxationTa" TEXT,
    "requiredEducationLevels" JSONB NOT NULL,
    "higherQualificationRestricted" BOOLEAN NOT NULL DEFAULT false,
    "requiredSubjects" JSONB NOT NULL,
    "minMarksPercentGeneral" DECIMAL(5,2),
    "minMarksPercentReserved" DECIMAL(5,2),
    "marksRuleStatus" TEXT NOT NULL DEFAULT 'NOT_SPECIFIED',
    "requiredCertificates" JSONB NOT NULL,
    "higherQualCannotSubstitute" BOOLEAN NOT NULL DEFAULT false,
    "requiresPhysicalTest" BOOLEAN NOT NULL DEFAULT false,
    "physicalRuleStatus" TEXT NOT NULL DEFAULT 'NONE',
    "otherRuleChecks" JSONB NOT NULL,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "archivedAt" TIMESTAMP(3),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdById" UUID,
    "updatedById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EligibilityRule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Exam_slug_key" ON "Exam"("slug");

-- CreateIndex
CREATE INDEX "Exam_board_idx" ON "Exam"("board");

-- CreateIndex
CREATE INDEX "Exam_status_sortOrder_idx" ON "Exam"("status", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "RecruitmentNotification_slug_key" ON "RecruitmentNotification"("slug");

-- CreateIndex
CREATE INDEX "RecruitmentNotification_examId_status_sortOrder_idx" ON "RecruitmentNotification"("examId", "status", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "ExamPost_slug_key" ON "ExamPost"("slug");

-- CreateIndex
CREATE INDEX "ExamPost_notificationId_status_sortOrder_idx" ON "ExamPost"("notificationId", "status", "sortOrder");

-- CreateIndex
CREATE INDEX "EligibilityRule_postId_status_sortOrder_idx" ON "EligibilityRule"("postId", "status", "sortOrder");

-- AddForeignKey
ALTER TABLE "RecruitmentNotification" ADD CONSTRAINT "RecruitmentNotification_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamPost" ADD CONSTRAINT "ExamPost_notificationId_fkey" FOREIGN KEY ("notificationId") REFERENCES "RecruitmentNotification"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EligibilityRule" ADD CONSTRAINT "EligibilityRule_postId_fkey" FOREIGN KEY ("postId") REFERENCES "ExamPost"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Enable Row Level Security (consistent with User, PasswordResetSession, and ContactMessage; server connects via Prisma)
ALTER TABLE "public"."Exam" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."RecruitmentNotification" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."ExamPost" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."EligibilityRule" ENABLE ROW LEVEL SECURITY;
