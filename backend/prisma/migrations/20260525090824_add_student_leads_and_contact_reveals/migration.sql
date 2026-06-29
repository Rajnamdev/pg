-- CreateTable
CREATE TABLE "student_leads" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "otp" TEXT,
    "otp_expiry" TIMESTAMP(3),
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact_reveals" (
    "id" TEXT NOT NULL,
    "student_lead_id" TEXT NOT NULL,
    "pg_id" TEXT NOT NULL,
    "pg_name" TEXT NOT NULL,
    "owner_phone" TEXT NOT NULL,
    "revealed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_reveals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "student_leads_email_phone_key" ON "student_leads"("email", "phone");

-- AddForeignKey
ALTER TABLE "contact_reveals" ADD CONSTRAINT "contact_reveals_student_lead_id_fkey" FOREIGN KEY ("student_lead_id") REFERENCES "student_leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
