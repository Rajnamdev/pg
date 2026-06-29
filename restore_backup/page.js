import { notFound } from 'next/navigation'
import Link from 'next/link'
import styles from './page.module.css'
import InquiryForm from './InquiryForm'
import ImageGallery from './ImageGallery'
import ContactBox from './ContactBox'
import ReviewSection from './ReviewSection'
import SaveButton from '@/components/ui/SaveButton'

// SVG Icons helper library for premium UI rendering (no emojis)
const Icons = {
  Location: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'text-bottom', marginRight: '4px' }}>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  ),
  Room: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  Bathroom: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16V8a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8" />
      <path d="M4 12h16M12 2v4M12 22v-4M8 18h8" />
    </svg>
  ),
  Food: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="
<truncated 20300 bytes>
cality?.nearbyColleges?.length > 0 && (
                <div className={styles.detailsBoxCol}>
                  <h3 className={styles.detailsTitle}>Nearby Colleges</h3>
                  <div className={styles.collegesFlex}>
                    {pg.locality.nearbyColleges.map(c => (
                      <span key={c} className={styles.collegePillItem}>{c}</span>
                    ))}
                  </div>
                </div>
              )}
              {pg.rules?.curfewTime && (
                <div className={styles.detailsBoxCol}>
                  <h3 className={styles.detailsTitle}>Curfew / Gate Closing</h3>
                  <p className={styles.curfewText}>
                    <Icons.Curfew /> Gate closes at <strong>{pg.rules.curfewTime}</strong>
                  </p>
                </div>
              )}
            </div>

            {/* Reviews Section */}
            <div style={{ marginTop: '2rem' }}>
              <ReviewSection slug={slug} />
            </div>
          </div>

          {/* Bottom Right Column: Contact, Inquiry, and Stats */}
          <div className={styles.bottomRowRight}>
            <div className={styles.sidebarStickyBlock}>
              {/* Contact Box (Call/WhatsApp) */}
              <ContactBox pgId={pg.id} pgName={pg.name} />

              <div className={styles.sidebarDivider}><span>or send a message</span></div>

              {/* Inquiry Form */}
              <div className={styles.sidebarInquiryCard}>
                <h3 className={styles.sidebarCardTitle}>Send Enquiry</h3>
                <InquiryForm pgId={pg.id} pgName={pg.name} />
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}

The above content shows the entire, complete file contents of the requested file.