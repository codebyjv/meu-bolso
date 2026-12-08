-- Finanças (caixinhas) e transações recorrentes

-- AlterEnum
ALTER TYPE "AccountType" ADD VALUE 'SAVINGS';

-- CreateEnum
CREATE TYPE "EntryStatus" AS ENUM ('PLANNED', 'CONFIRMED');

-- CreateEnum
CREATE TYPE "RecurringFrequency" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY');

-- AlterTable
ALTER TABLE "Account"
  ADD COLUMN "reserve" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "goalCents" INTEGER;

-- AlterTable
ALTER TABLE "Entry"
  ADD COLUMN "transferAccountId" TEXT,
  ADD COLUMN "status" "EntryStatus" NOT NULL DEFAULT 'CONFIRMED',
  ADD COLUMN "recurringRuleId" TEXT;

-- CreateTable
CREATE TABLE "RecurringRule" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "categoryId" TEXT,
    "description" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "kind" "EntryKind" NOT NULL DEFAULT 'EXPENSE',
    "frequency" "RecurringFrequency" NOT NULL DEFAULT 'MONTHLY',
    "interval" INTEGER NOT NULL DEFAULT 1,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "nextRunDate" TIMESTAMP(3) NOT NULL,
    "autoPost" BOOLEAN NOT NULL DEFAULT true,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecurringRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecurringSkip" (
    "id" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecurringSkip_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RecurringRule_userId_active_idx" ON "RecurringRule"("userId", "active");

-- CreateIndex
CREATE INDEX "RecurringRule_userId_nextRunDate_idx" ON "RecurringRule"("userId", "nextRunDate");

-- CreateIndex
CREATE UNIQUE INDEX "RecurringSkip_ruleId_date_key" ON "RecurringSkip"("ruleId", "date");

-- CreateIndex
CREATE INDEX "Entry_userId_status_idx" ON "Entry"("userId", "status");

-- CreateIndex
CREATE INDEX "Entry_recurringRuleId_date_idx" ON "Entry"("recurringRuleId", "date");

-- AddForeignKey
ALTER TABLE "RecurringRule" ADD CONSTRAINT "RecurringRule_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecurringSkip" ADD CONSTRAINT "RecurringSkip_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "RecurringRule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entry" ADD CONSTRAINT "Entry_transferAccountId_fkey" FOREIGN KEY ("transferAccountId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entry" ADD CONSTRAINT "Entry_recurringRuleId_fkey" FOREIGN KEY ("recurringRuleId") REFERENCES "RecurringRule"("id") ON DELETE SET NULL ON UPDATE CASCADE;
