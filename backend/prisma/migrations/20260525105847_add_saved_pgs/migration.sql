-- CreateTable
CREATE TABLE "saved_pgs" (
    "id" TEXT NOT NULL,
    "student_lead_id" TEXT NOT NULL,
    "pg_id" TEXT NOT NULL,
    "saved_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_pgs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "saved_pgs_student_lead_id_pg_id_key" ON "saved_pgs"("student_lead_id", "pg_id");

-- AddForeignKey
ALTER TABLE "saved_pgs" ADD CONSTRAINT "saved_pgs_student_lead_id_fkey" FOREIGN KEY ("student_lead_id") REFERENCES "student_leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
