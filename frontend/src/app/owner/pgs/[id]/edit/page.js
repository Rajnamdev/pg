'use client'
import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { useRequireAuth } from '@/hooks/useAuth'
import { API_BASE } from '@/lib/config'
import styles from '../../add/page.module.css'   // reuse add styles
import PhotoUploader from '@/components/ui/PhotoUploader'

const API = API_BASE

const AMENITY_KEYS = [
  ['wifi',         'Wi-Fi'],
  ['foodIncluded', 'Food Included'],
  ['ac',           'AC'],
  ['geyser',       'Geyser'],
  ['laundry',      'Laundry'],
  ['parking',      'Parking'],
  ['cctv',         'CCTV'],
  ['gym',          'Gym'],
  ['studyRoom',    'Study Room'],
  ['powerBackup',  'Power Backup'],
]

const ROOM_TYPES = ['SINGLE', 'DOUBLE', 'TRIPLE', 'QUAD']

export default function EditPgPage() {
  const router = useRouter()
  const { id } = useParams()
  const { user, loading } = useRequireAuth('OWNER')

  const [localities, setLocalities] = useState([])
  const [saving, setSaving]         = useState(false)
  const [fetching, setFetching]     = useState(true)
  const [error, setError]           = useState('')
  const [step, setStep]             = useState(1) // 1=Basic, 2=Rooms, 3=Amenities, 4=Photos

  // Form state
  const [form, setForm] = useState({
    name: '', description: '', address: '', city: 'Bhopal',
    localityId: '', genderType: 'BOYS', ownerContact: '',
  })
  const [amenities, setAmenities] = useState({})
  const [rules, setRules] = useState({
    nonVegAllowed: true, smokingAllowed: false,
    drinkingAllowed: false, guestsAllowed: true, gateClosingTime: '22:00',
  })
  const [rooms, setRooms] = useState([
    { type: 'SINGLE', pricePerMonth: '', depositAmount: '', totalBeds: 1, availableBeds: 1, isAvailable: true },
  ])
  const [photos, setPhotos] = useState([])

  // Load localities and original PG data
  useEffect(() => {
    if (!id) return

    Promise.all([
      fetch(`${API}/pgs/meta/localities`, { credentials: 'include' }).then(r => r.json()),
      fetch(`${API}/pgs/owner/${id}`, { credentials: 'include' }).then(r => r.json())
    ])
      .then(([locData, pgData]) => {
        setLocalities(locData.data?.localities ?? [])
        
        const pg = pgData.data?.pg
        if (pg) {
          setForm({
            name: pg.name || '',
            description: pg.description || '',
            address: pg.address || '',
            city: pg.city || 'Bhopal',
            localityId: pg.locality?.id || pg.localityId || '',
            genderType: pg.genderType || 'BOYS',
            ownerContact: pg.ownerContact || '',
          })
          
          // Map amenities (array of objects to simple key-value boolean map)
          const amObj = {}
          if (pg.amenities) {
            Object.keys(pg.amenities).forEach(k => {
              if (pg.amenities[k] === true) {
                amObj[k] = true
              }
            })
          }
          setAmenities(amObj)

          // Map rules
          if (pg.rules) {
            setRules({
              nonVegAllowed: pg.rules.nonVegAllowed ?? true,
              smokingAllowed: pg.rules.smokingAllowed ?? false,
              drinkingAllowed: pg.rules.drinkingAllowed ?? false,
              guestsAllowed: pg.rules.visitorsAllowed ?? pg.rules.guestsAllowed ?? true,
              gateClosingTime: pg.rules.curfewTime ?? pg.rules.gateClosingTime ?? '22:00',
            })
          }

          // Map rooms
          if (Array.isArray(pg.rooms) && pg.rooms.length > 0) {
            setRooms(pg.rooms.map(r => ({
              id: r.id,
              type: r.type,
              pricePerMonth: r.pricePerMonth.toString(),
              depositAmount: (r.depositAmount || 0).toString(),
              totalBeds: r.totalBeds,
              availableBeds: r.availableBeds,
              isAvailable: r.isAvailable,
            })))
          }

          // Map photos
          if (Array.isArray(pg.photos)) {
            setPhotos(pg.photos.map(p => ({
              url: p.url,
              isCover: p.isCover,
              name: p.altText || 'PG Photo'
            })))
          }
        } else {
          setError('PG Listing not found or you do not have permission to edit it.')
        }
      })
      .catch((e) => {
        console.error(e)
        setError('Error loading PG details.')
      })
      .finally(() => setFetching(false))
  }, [id])

  const setF = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }))
  const setA = (k) => () => setAmenities(p => ({ ...p, [k]: !p[k] }))
  const setR = (k, v) => setRules(p => ({ ...p, [k]: v }))

  const addRoom = () =>
    setRooms(p => [...p, { type: 'SINGLE', pricePerMonth: '', depositAmount: '', totalBeds: 1, availableBeds: 1, isAvailable: true }])

  const removeRoom = (i) =>
    setRooms(p => p.filter((_, idx) => idx !== i))

  const setRoomField = (i, k) => (e) =>
    setRooms(p => p.map((r, idx) => idx === i ? { ...r, [k]: e.target.value } : r))

  const handleSubmit = async () => {
    setSaving(true); setError('')
    try {
      const payload = {
        ...form,
        amenities,
        rules,
        rooms: rooms.map(r => ({
          type:          r.type,
          pricePerMonth: Number(r.pricePerMonth),
          depositAmount: Number(r.depositAmount) || 0,
          totalBeds:     Number(r.totalBeds),
          availableBeds: Number(r.availableBeds),
          isAvailable:   r.isAvailable === true || r.isAvailable === 'true',
        })),
        photos: photos.map((p, idx) => ({
          url:       p.url,
          isCover:   p.isCover,
          sortOrder: idx,
        })),
      }
      const res  = await fetch(`${API}/pgs/owner/${id}`, {
        method:      'PUT',
        credentials: 'include',
        headers:     { 'Content-Type': 'application/json' },
        body:        JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Failed to update PG.'); return }
      router.refresh()
      router.push('/owner/dashboard?tab=pgs')
    } catch (e) { setError('Network error — make sure the backend is running.') }
    finally { setSaving(false) }
  }

  if (loading || fetching) return <div style={{ padding: '4rem', textAlign: 'center' }}><div className="spinner" /></div>

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <Link href="/owner/dashboard" className={styles.back}>← Back to Dashboard</Link>
        <h1 className={styles.title}>Edit PG Listing</h1>
        <p className={styles.sub}>Update the details below. Admin will review and approve your listing.</p>
      </div>

      {/* Step Progress */}
      <div className={styles.steps}>
        {[['1', 'Basic Info'], ['2', 'Rooms & Pricing'], ['3', 'Amenities & Rules'], ['4', 'PG Photos']].map(([n, label]) => (
          <div key={n} className={`${styles.step} ${step === Number(n) ? styles.stepActive : step > Number(n) ? styles.stepDone : ''}`}>
            <div className={styles.stepNum}>{step > Number(n) ? '✓' : n}</div>
            <span>{label}</span>
          </div>
        ))}
      </div>

      {error && <div className={styles.errorBox}>{error}</div>}

      <div className={styles.card}>
        {/* ── Step 1: Basic Info ─────────────────────── */}
        {step === 1 && (
          <div>
            <div className={styles.grid2}>
              <div className="form-group">
                <label className="label">PG Name *</label>
                <input className="input" placeholder="e.g. Sharma Boys PG" value={form.name} onChange={setF('name')} required />
              </div>
              <div className="form-group">
                <label className="label">Contact Phone *</label>
                <input className="input" type="tel" placeholder="9876543210" maxLength={10} value={form.ownerContact} onChange={setF('ownerContact')} />
              </div>
            </div>

            <div className={styles.grid2}>
              <div className="form-group">
                <label className="label">Locality *</label>
                <select className="input" value={form.localityId} onChange={setF('localityId')} required>
                  <option value="">Select locality</option>
                  {localities.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="label">For (Gender) *</label>
                <select className="input" value={form.genderType} onChange={setF('genderType')}>
                  <option value="BOYS">Boys Only</option>
                  <option value="GIRLS">Girls Only</option>
                  <option value="BOTH">Co-ed (Both)</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="label">Full Address</label>
              <input className="input" placeholder="House no., street, area..." value={form.address} onChange={setF('address')} />
            </div>

            <div className="form-group">
              <label className="label">Description</label>
              <textarea className="input" rows={4} placeholder="Describe your PG — nearby colleges, facilities, ideal for whom..." value={form.description} onChange={setF('description')} style={{ resize: 'vertical' }} />
            </div>
          </div>
        )}

        {/* ── Step 2: Rooms ──────────────────────────── */}
        {step === 2 && (
          <div>
            <p className={styles.stepHint}>Add each room type you offer with pricing. You can add multiple.</p>
            {rooms.map((room, i) => (
              <div key={i} className={styles.roomBlock}>
                <div className={styles.roomBlockHeader}>
                  <h3>Room Type {i + 1}</h3>
                  {rooms.length > 1 && <button type="button" onClick={() => removeRoom(i)} className={`btn btn-ghost btn-sm ${styles.removeBtn}`}>✕ Remove</button>}
                </div>
                <div className={styles.grid3}>
                  <div className="form-group">
                    <label className="label">Type</label>
                    <select className="input" value={room.type} onChange={setRoomField(i, 'type')}>
                      {ROOM_TYPES.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="label">Rent / Month (₹) *</label>
                    <input className="input" type="number" placeholder="6000" min={0} value={room.pricePerMonth} onChange={setRoomField(i, 'pricePerMonth')} />
                  </div>
                  <div className="form-group">
                    <label className="label">Security Deposit (₹)</label>
                    <input className="input" type="number" placeholder="6000" min={0} value={room.depositAmount} onChange={setRoomField(i, 'depositAmount')} />
                  </div>
                  <div className="form-group">
                    <label className="label">Total Beds</label>
                    <input className="input" type="number" min={1} value={room.totalBeds} onChange={setRoomField(i, 'totalBeds')} />
                  </div>
                  <div className="form-group">
                    <label className="label">Available Beds</label>
                    <input className="input" type="number" min={0} value={room.availableBeds} onChange={setRoomField(i, 'availableBeds')} />
                  </div>
                  <div className="form-group">
                    <label className="label">Status</label>
                    <select className="input" value={room.isAvailable} onChange={e => setRooms(p => p.map((r, idx) => idx === i ? { ...r, isAvailable: e.target.value === 'true' } : r))}>
                      <option value="true">Available</option>
                      <option value="false">Full</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
            <button type="button" className="btn btn-outline btn-sm" onClick={addRoom}>+ Add Another Room Type</button>
          </div>
        )}

        {/* ── Step 3: Amenities & Rules ──────────────── */}
        {step === 3 && (
          <div>
            <h2 className={styles.subTitle}>Amenities</h2>
            <div className={styles.amenitiesGrid}>
              {AMENITY_KEYS.map(([key, label]) => (
                <label key={key} className={`${styles.amenityToggle} ${amenities[key] ? styles.amenityOn : ''}`}>
                  <input type="checkbox" checked={!!amenities[key]} onChange={setA(key)} />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <h2 className={styles.subTitle} style={{ marginTop: '2rem' }}>House Rules</h2>
            <div className={styles.rulesGrid}>
              {[
                ['smokingAllowed',  'Smoking Allowed'],
                ['drinkingAllowed', 'Drinking Allowed'],
                ['guestsAllowed',   'Visitors Allowed'],
                ['cookingAllowed',  'Cooking Allowed'],
              ].map(([key, label]) => (
                <label key={key} className={`${styles.ruleToggle} ${rules[key] ? styles.ruleOn : ''}`}>
                  <input type="checkbox" checked={!!rules[key]} onChange={e => setR(key, e.target.checked)} />
                  <span>{label}</span>
                </label>
              ))}
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="label">Gate Closing Time</label>
                <input className="input" type="time" value={rules.gateClosingTime} onChange={e => setR('gateClosingTime', e.target.value)} style={{ maxWidth: 180 }} />
              </div>
            </div>
          </div>
        )}

        {/* ── Step 4: PG Photos ─────────────────────── */}
        {step === 4 && (
          <div>
            <p className={styles.stepHint} style={{ marginBottom: '1.25rem' }}>Upload high-quality images of your PG. Drag-and-drop to upload multiple photos, set cover photo, and remove photos as needed.</p>
            <PhotoUploader photos={photos} onChange={setPhotos} />
          </div>
        )}

      </div>

      {/* Navigation Buttons */}
      <div className={styles.btnRow}>
        {step > 1 && <button className="btn btn-outline" onClick={() => setStep(s => s - 1)}>← Back</button>}
        <span style={{ flex: 1 }} />
        {step < 4
          ? <button className="btn btn-primary" onClick={() => { if (!form.name || !form.localityId) { setError('Please fill Name and Locality.'); return } setError(''); setStep(s => s + 1) }}>Next →</button>
          : <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Submitting...' : 'Submit Changes'}</button>
        }
      </div>
    </div>
  )
}