import nodemailer from 'nodemailer'
import { randomInt } from 'crypto'

// Generate a cryptographically secure 6-digit OTP (100000–999999)
// Uses crypto.randomInt instead of Math.random() to avoid predictable values.
export function generateOtp() {
  return randomInt(100000, 1000000).toString()
}

// Send OTP email
// - Development (no SMTP configured): logs OTP to console only
// - Production: requires SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS in .env
export async function sendOtpEmail(to, name, otp) {
  // Dev-only: log OTP so it can be tested without real SMTP
  if (process.env.NODE_ENV !== 'production') {
    console.log(`\n  📧 OTP EMAIL ─────────────────────────────`)
    console.log(`     To:   ${to}`)
    console.log(`     Name: ${name}`)
    console.log(`\x1b[33m     OTP:  ${otp}\x1b[0m`)
    console.log(`  ──────────────────────────────────────────\n`)
  }

  // Skip actual email in development if no SMTP configured
  const hasSmtp = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  if (!hasSmtp) return { dev: true }

  // Production: send real email
  const transporter = nodemailer.createTransport({
    host:   process.env.SMTP_HOST,
    port:   Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })

  const html = `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:2rem;background:#f9f9f9;border-radius:12px;">
      <h2 style="color:#1c3829;margin-bottom:0.5rem;">🏠 BhopalPG — Your Login OTP</h2>
      <p style="color:#444;">Hi <strong>${name}</strong>,</p>
      <p style="color:#444;">Use the OTP below to log in to BhopalPG. It expires in <strong>10 minutes</strong>.</p>
      <div style="font-size:2.5rem;font-weight:900;letter-spacing:10px;color:#1c3829;background:#fff;padding:1.5rem;border-radius:8px;text-align:center;margin:1.5rem 0;border:2px dashed #c9a84c;">
        ${otp}
      </div>
      <p style="color:#888;font-size:0.85rem;">If you didn't request this, ignore this email.</p>
      <p style="color:#888;font-size:0.85rem;">— BhopalPG Team</p>
    </div>
  `

  return transporter.sendMail({
    from:    `"BhopalPG" <${process.env.SMTP_USER}>`,
    to,
    subject: `${otp} — Your BhopalPG Login OTP`,
    html,
  })
}
