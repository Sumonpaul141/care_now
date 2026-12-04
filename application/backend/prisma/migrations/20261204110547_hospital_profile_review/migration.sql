-- AlterTable
ALTER TABLE "hospitals" ADD COLUMN     "profile_review_required" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "supporting_documents" JSONB;
