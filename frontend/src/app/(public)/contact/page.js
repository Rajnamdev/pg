import Link from 'next/link'

export const metadata = {
  title: 'Contact Us — PGFinder',
  description: 'Get in touch with PGFinder for help finding PG accommodation in Bhopal.',
}

export default function ContactPage() {
  const PHONE = process.env.NEXT_PUBLIC_PLATFORM_CONTACT || '8976487428'
  const WA    = process.env.NEXT_PUBLIC_PLATFORM_WHATSAPP || '918976487428'

  return (
    <main style={{ minHeight: '70vh', padding: '4rem 0', background: 'var(--color-bg)' }}>
      <div className="container" style={{ maxWidth: '640px' }}>

        <Link href="/" style={{ color: 'var(--color-primary)', fontSize: '0.9rem', textDecoration: 'none' }}>
          ← Back to Home
        </Link>

        <h1 style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--color-text)', margin: '1.5rem 0 0.5rem', letterSpacing: '-0.02em' }}>
          Contact Us
        </h1>
        <p style={{ color: 'var(--color-muted)', fontSize: '1.05rem', marginBottom: '2.5rem', lineHeight: 1.6 }}>
          Need help finding a PG or have questions? Reach us directly — we reply fast.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Call */}
          <a
            href={`tel:${PHONE}`}
            style={{
              display: 'flex', alignItems: 'center', gap: '1rem',
              padding: '1.25rem 1.5rem',
              background: '#fff',
              border: '1.5px solid #ececec',
              borderRadius: '16px',
              textDecoration: 'none',
              color: 'var(--color-text)',
              transition: 'box-shadow 0.2s',
            }}
          >
            <span style={{ fontSize: '2rem' }}>📞</span>
            <div>
              <p style={{ fontWeight: 700, margin: 0 }}>Call Us Free</p>
              <p style={{ color: 'var(--color-muted)', fontSize: '0.9rem', margin: 0 }}>{PHONE}</p>
            </div>
          </a>

          {/* WhatsApp */}
          <a
            href={`https://wa.me/${WA}?text=Hi! I need help finding a PG in Bhopal.`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'flex', alignItems: 'center', gap: '1rem',
              padding: '1.25rem 1.5rem',
              background: '#f0fdf4',
              border: '1.5px solid #86efac',
              borderRadius: '16px',
              textDecoration: 'none',
              color: 'var(--color-text)',
              transition: 'box-shadow 0.2s',
            }}
          >
            <span style={{ fontSize: '2rem' }}>💬</span>
            <div>
              <p style={{ fontWeight: 700, margin: 0 }}>WhatsApp</p>
              <p style={{ color: '#15803d', fontSize: '0.9rem', margin: 0 }}>Chat with us instantly</p>
            </div>
          </a>
        </div>

        <div style={{
          marginTop: '2.5rem',
          padding: '1.5rem',
          background: '#f9f8ff',
          borderRadius: '16px',
          border: '1.5px solid #ede9ff',
        }}>
          <p style={{ fontWeight: 700, color: 'var(--color-text)', marginBottom: '0.5rem' }}>📍 Based in Bhopal</p>
          <p style={{ color: 'var(--color-muted)', fontSize: '0.9rem', lineHeight: 1.6, margin: 0 }}>
            We are a Bhopal-first platform helping students find verified PG accommodation
            near MANIT, LNCT, Barkatullah University, and other institutions.
            <br />Available Mon–Sat, 10am – 7pm.
          </p>
        </div>
      </div>
    </main>
  )
}
