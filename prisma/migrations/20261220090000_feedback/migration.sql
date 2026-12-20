-- CreateEnum
CREATE TYPE "FeedbackStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "Appointment" ADD COLUMN     "feedbackSentAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "Feedback" (
    "id" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "lang" TEXT NOT NULL DEFAULT 'bn',
    "status" "FeedbackStatus" NOT NULL DEFAULT 'PENDING',
    "sample" BOOLEAN NOT NULL DEFAULT false,
    "sourceHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),

    CONSTRAINT "Feedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Feedback_sourceHash_key" ON "Feedback"("sourceHash");

-- CreateIndex
CREATE INDEX "Feedback_status_createdAt_idx" ON "Feedback"("status", "createdAt");


-- Placeholder notes shown at launch. They are marked as samples so the admin can tell
-- them apart and delete them once real feedback arrives.
INSERT INTO "Feedback" ("id", "body", "lang", "status", "sample", "createdAt", "reviewedAt") VALUES
  ('sample_feedback_1', 'I was nervous about being recognised, but nobody asked my name. I finally said things I had kept inside for years.', 'en', 'APPROVED', true, CURRENT_TIMESTAMP - INTERVAL '9 days', CURRENT_TIMESTAMP),
  ('sample_feedback_2', 'কারও কাছে বলতে পারছিলাম না। এখানে কথা বলে মনটা অনেক হালকা লাগছে। ধন্যবাদ।', 'bn', 'APPROVED', true, CURRENT_TIMESTAMP - INTERVAL '6 days', CURRENT_TIMESTAMP),
  ('sample_feedback_3', 'The counselor listened without judging me at all. I left the session with a small plan and a lot more hope.', 'en', 'APPROVED', true, CURRENT_TIMESTAMP - INTERVAL '4 days', CURRENT_TIMESTAMP),
  ('sample_feedback_4', 'পরীক্ষার চাপে ভেঙে পড়ছিলাম। ক্যামেরা বন্ধ রেখেই কথা বলেছি, কেউ বিচার করেনি। খুব উপকার পেয়েছি।', 'bn', 'APPROVED', true, CURRENT_TIMESTAMP - INTERVAL '2 days', CURRENT_TIMESTAMP);
