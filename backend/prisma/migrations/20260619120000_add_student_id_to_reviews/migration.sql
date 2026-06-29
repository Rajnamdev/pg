-- Add student_id column to reviews for proper FK-based duplicate prevention
ALTER TABLE "reviews" ADD COLUMN "student_id" TEXT;

-- Add unique constraint to enforce one-review-per-student-per-PG at DB level
CREATE UNIQUE INDEX "reviews_student_id_pg_id_key" ON "reviews"("student_id", "pg_id");

-- Add FK constraint (nullable for existing rows without student_id)
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_student_id_fkey" 
  FOREIGN KEY ("student_id") REFERENCES "student_leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
