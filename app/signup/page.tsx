'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { LANGUAGE_NAMES, useLanguage } from '@/lib/language-context'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function SignupPage() {
  const supabase = createClient()
  const router = useRouter()
  const { language, setLanguage } = useLanguage()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [zip, setZip] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [country, setCountry] = useState('')
  const [crossStreets, setCrossStreets] = useState('')
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null)
  const [zipStatus, setZipStatus] = useState<'idle'|'checking'|'found'|'notfound'>('idle')
  const [radius, setRadius] = useState('5')
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(false)
  const [awaitingEmail, setAwaitingEmail] = useState(false)
  const lookupTimer = useRef<any>(null)

  // Permissions decided HERE on signup, not after login.
  // Location: must tap Enable and answer the browser popup.
  // Notifications: optional.
  const [locChoice, setLocChoice] = useState<'granted'|'denied'|null>(null)
  const [gps, setGps] = useState<{ lat: number; lon: number } | null>(null)
  const [notifChoice, setNotifChoice] = useState<'granted'|'denied'|null>(null)

  const touch = (k: string) => setTouched(t => ({ ...t, [k]: true }))

  // If this browser already granted either permission, pre-fill it.
  useEffect(() => {
    try {
      if ('Notification' in window && Notification.permission === 'granted') setNotifChoice('granted')
      if (navigator.permissions) {
        navigator.permissions.query({ name: 'geolocation' as any }).then((p: any) => {
          if (p.state === 'granted') {
            navigator.geolocation.getCurrentPosition(
              pos => {
                setGps({ lat: Math.round(pos.coords.latitude * 1000) / 1000, lon: Math.round(pos.coords.longitude * 1000) / 1000 })
                setLocChoice('granted')
              },
              () => {},
              { enableHighAccuracy: false, timeout: 10000 }
            )
          }
        }).catch(() => {})
      }
    } catch {}
  }, [])

  const enableLocation = () => {
    if (!navigator.geolocation) { setLocChoice('denied'); return }
    navigator.geolocation.getCurrentPosition(
      pos => {
        // Rounded to ~1 block. Exact position is never stored or shared.
        setGps({ lat: Math.round(pos.coords.latitude * 1000) / 1000, lon: Math.round(pos.coords.longitude * 1000) / 1000 })
        setLocChoice('granted')
      },
      () => setLocChoice('denied'),
      { enableHighAccuracy: false, timeout: 10000 }
    )
  }

  const enableNotifications = async () => {
    try {
      const r = await Notification.requestPermission()
      setNotifChoice(r === 'granted' ? 'granted' : 'denied')
    } catch { setNotifChoice('denied') }
  }

  // AUTO-FILL city/state/country/coords from ZIP, anywhere in the world.
  const lookupZip = async (zipValue: string) => {
    const z = zipValue.trim()
    if (z.length < 3) { setZipStatus('idle'); return }
    setZipStatus('checking')
    try {
      const res = await fetch(`/api/zips?zip=${encodeURIComponent(z)}`, { cache: 'no-store' }).then(r => r.json())
      if (res?.city && res.city !== 'your area') {
        const parts = String(res.city).split(',').map((s: string) => s.trim()).filter(Boolean)
        setCity(parts[0] || res.city)
        const st = res.state || res.state_code || res.region || parts[1] || ''
        if (st) setState(st)
        const ctry = res.country || res.country_name || res.country_code || parts[2] || ''
        if (ctry) setCountry(ctry)
        else if (/^\d{5}(-\d{4})?$/.test(z)) setCountry('United States')
        const lat = res.lat ?? res.latitude
        const lon = res.lon ?? res.lng ?? res.longitude
        if (lat != null && lon != null) setCoords({ lat: Number(lat), lon: Number(lon) })
        setZipStatus('found')
      } else {
        setZipStatus('notfound')
      }
    } catch {
      setZipStatus('notfound')
    }
  }

  const onZipChange = (v: string) => {
    setZip(v)
    setCoords(null)
    clearTimeout(lookupTimer.current)
    lookupTimer.current = setTimeout(() => lookupZip(v), 500)
  }

  const errors = useMemo(() => {
    const e: Record<string, string> = {}
    if (displayName.trim().length < 2) e.name = 'Enter your name'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = 'Enter a valid email'
    if (password.length < 8) e.password = 'Password needs at least 8 characters'
    if (confirm !== password) e.confirm = 'Passwords do not match'
    if (zip.trim().length < 3) e.zip = 'Enter your ZIP / postal code'
    else if (zipStatus === 'notfound') e.zip = 'We could not find that ZIP. Check it, or fill city/state/country below.'
    if (!city.trim()) e.city = 'City is required'
    if (!country.trim()) e.country = 'Country is required'
    if (!language) e.language = 'Pick your language'
    if (!locChoice) e.location = 'Tap Enable Location below so your Block Map and feed are accurate'
    return e
  }, [displayName, email, password, confirm, zip, zipStatus, city, country, language, locChoice])

  const missing = Object.values(errors)
  const valid = missing.length === 0 && zipStatus !== 'checking'

  const fieldErr = (k: string) =>
    touched[k] && errors[k] ? <p className="text-xs font-bold text-red-300 mt-1">{errors[k]}</p> : null

  const inputCls = (k: string) =>
    `w-full p-3 rounded-xl bg-white text-black font-semibold outline-none ${touched[k] && errors[k] ? 'ring-2 ring-red-400' : ''}`

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched({ name:true, email:true, password:true, confirm:true, zip:true, city:true, country:true, language:true })
    if (!valid) { setMsg('Please fill in every required box marked *.'); return }
    setLoading(true)
    setMsg('Creating account...')
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            display_name: displayName.trim(),
            username: displayName.trim(),
            zip_code: zip.trim(),
            city: city.trim(),
            state: state.trim(),
            country: country.trim(),
            cross_streets: crossStreets.trim(),
            preferred_language: language,
            radius_mi: radius,
            lat: coords?.lat ?? null,
            lon: coords?.lon ?? null,
            lng: coords?.lon ?? null,
            location_permission: locChoice,
            gps_lat: gps?.lat ?? null,
            gps_lon: gps?.lon ?? null,
            notifications_permission: notifChoice ?? 'skipped',
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/feed`,
        },
      })
      if (error) throw error
      // Permissions were decided on signup. Never show the feed wall.
      try { localStorage.setItem('sss_permissions_decided', '1') } catch {}
      if (!data.session) {
        setAwaitingEmail(true)
        setMsg(`Almost in! We sent a verification link to ${email.trim().toLowerCase()}. Click it to verify your email and enter your area feed. Check spam or promotions too.`)
        return
      }
      setMsg('Account created! Taking you to your area feed...')
      router.push('/feed')
      router.refresh()
    } catch (err: any) {
      setMsg(err.message || 'Signup failed. Check console (F12).')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full relative flex items-center justify-center px-6 py-10">
      <div className="absolute inset-0 bg-cover bg-center bg-fixed" style={{ backgroundImage: `url('/golden_droplet_heart_wallpaper.jpg')` }} />
      <div className="absolute inset-0 bg-black/50" />
      <div className="relative z-10 max-w-7xl w-full grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-10 items-center">
        <div className="text-left">
          <h1 className="text-5xl font-black text-white leading-tight drop-shadow-xl">【entity-Facebook¦canonical_name=Facebook】 shows you the world.<br/>We show you your area.</h1>
          <p className="mt-6 text-lg text-white/90 font-semibold">Your neighbor has a free couch. Another needs a job. Someone nearby just posted an update.</p>
          <p className="mt-4 text-base text-white/70">Sweet Social Space is personalized to your area within {radius} miles of YOU — wherever you are in the world. Local feed, local focus.</p>
          <div className="mt-4 bg-white/10 border border-white/20 rounded-xl p-4">
            <p className="text-sm font-bold text-white">📍 Why we need your location:</p>
            <ul className="text-sm text-white/80 mt-2 space-y-1">
              <li>• Show you posts from your actual neighborhood</li>
              <li>• Give you accurate local weather & alerts</li>
              <li>• Connect you with nearby events & businesses</li>
              <li>• Keep your community safe and relevant</li>
            </ul>
          </div>
          <p className="mt-6 text-sm font-bold text-white/50 tracking-widest uppercase">Speak Freely. Love Your Neighbor.</p>
        </div>

        <div className="w-full bg-black/40 backdrop-blur-xl rounded-2xl border border-white/10 p-8 shadow-2xl">
          <h2 className="text-3xl font-black text-white text-center mb-4">Join Your Area</h2>
          <form onSubmit={handleSignup} className="space-y-3" noValidate>
            <div>
              <input type="text" value={displayName} onChange={e=>setDisplayName(e.target.value)} onBlur={()=>touch('name')} placeholder="Your name *" className={inputCls('name')} autoComplete="name" />
              {fieldErr('name')}
            </div>
            <div>
              <input type="email" value={email} onChange={e=>setEmail(e.target.value)} onBlur={()=>touch('email')} placeholder="Your email address *" className={inputCls('email')} autoComplete="email" />
              {fieldErr('email')}
              <p className="text-xs text-white/50 mt-1">We will send a verification link to this email.</p>
            </div>
            <div>
              <input type="password" value={password} onChange={e=>setPassword(e.target.value)} onBlur={()=>touch('password')} placeholder="Create a password (8+ characters) *" className={inputCls('password')} autoComplete="new-password" />
              {fieldErr('password')}
            </div>
            <div>
              <input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} onBlur={()=>touch('confirm')} placeholder="Confirm password *" className={inputCls('confirm')} autoComplete="new-password" />
              {fieldErr('confirm')}
              {confirm && confirm === password && <p className="text-xs font-bold text-emerald-300 mt-1">✓ Passwords match</p>}
            </div>

            <div className="pt-2 border-t border-white/10">
              <p className="text-xs font-black tracking-widest text-white/50 mb-2 uppercase">Where are you? (Required)</p>
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-3 mb-3">
                <p className="text-xs text-blue-200 font-semibold">🔒 Your Privacy Protected</p>
                <p className="text-xs text-white/70 mt-1">Your feed runs on your zip code. Location only sharpens your Block Map and distances, rounded to about a block. Your exact address is never shared.</p>
              </div>

              <div>
                <input type="text" value={zip} onChange={e=>onZipChange(e.target.value)} onBlur={e=>{ touch('zip'); lookupZip(e.target.value) }} placeholder="Zip / Postal Code *" className={inputCls('zip')} autoComplete="postal-code" />
                {zipStatus === 'checking' && <p className="text-xs font-bold text-white/60 mt-1">Checking ZIP…</p>}
                {zipStatus === 'found' && <p className="text-xs font-bold text-emerald-300 mt-1">✓ {city}{state ? `, ${state}` : ''}{country ? ` • ${country}` : ''}</p>}
                {fieldErr('zip')}
              </div>

              <div className="grid grid-cols-2 gap-3 mt-3">
                <div>
                  <input type="text" value={city} onChange={e=>setCity(e.target.value)} onBlur={()=>touch('city')} placeholder="City *" className={inputCls('city')} autoComplete="address-level2" />
                  {fieldErr('city')}
                </div>
                <input type="text" value={state} onChange={e=>setState(e.target.value)} placeholder="State / Province" className="w-full p-3 rounded-xl bg-white text-black font-semibold" autoComplete="address-level1" />
                <div>
                  <input type="text" value={country} onChange={e=>setCountry(e.target.value)} onBlur={()=>touch('country')} placeholder="Country *" className={inputCls('country')} autoComplete="country-name" />
                  {fieldErr('country')}
                </div>
                <input type="text" value={crossStreets} onChange={e=>setCrossStreets(e.target.value)} placeholder="Cross streets (optional)" className="w-full p-3 rounded-xl bg-white text-black font-semibold" />
              </div>
              <p className="text-xs text-white/50 mt-1">Cross streets help neighbors place you. No exact address needed.</p>

              <div className="grid grid-cols-2 gap-3 mt-3">
                <div>
                  <label className="text-xs font-black tracking-widest text-white/50 uppercase">Preferred language *</label>
                  <select value={language} onChange={e=>setLanguage(e.target.value as any)} onBlur={()=>touch('language')} className="w-full mt-1 p-3 rounded-xl bg-white text-black font-semibold">
                    {Object.entries(LANGUAGE_NAMES).map(([code, name]) => (
                      <option key={code} value={code}>{name}</option>
                    ))}
                  </select>
                  {fieldErr('language')}
                </div>
                <div>
                  <label className="text-xs font-black tracking-widest text-white/50 uppercase">Feed radius</label>
                  <select value={radius} onChange={e=>setRadius(e.target.value)} className="w-full mt-1 p-3 rounded-xl bg-white text-black font-semibold">
                    <option value="5">5 miles</option>
                    <option value="10">10 miles</option>
                    <option value="15">15 miles</option>
                    <option value="20">20 miles</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 space-y-3">
              <p className="text-xs font-black tracking-widest text-white/50 uppercase">Permissions</p>

              <div className="flex justify-between items-start gap-3 bg-amber-500/10 rounded-xl p-3 border border-amber-500/30">
                <div className="flex-1">
                  <p className="text-white font-bold text-xs">📍 Location *</p>
                  <p className="text-white/60 text- mt-1 leading-tight">Needed for your Block Map, The Drop in your zip, and accurate distances. Rounded to about a block, never your exact address.</p>
                  {locChoice === 'granted' && <p className="text-emerald-300 text- mt-1 font-bold">✓ Granted</p>}
                  {locChoice === 'denied' && <p className="text-amber-300 text- mt-1 font-bold">Denied. Your feed will use your ZIP center. You can enable it later in browser settings.</p>}
                </div>
                {locChoice !== 'granted' && (
                  <button type="button" onClick={enableLocation} className="bg-white text-black text- font-black px-3 py-2 rounded-full hover:bg-white/90 shrink-0">
                    Enable Location
                  </button>
                )}
              </div>

              <div className="flex justify-between items-start gap-3 bg-white/[0.05] rounded-xl p-3 border border-white/10">
                <div className="flex-1">
                  <p className="text-white font-bold text-xs">🔔 Notifications (optional)</p>
                  <p className="text-white/60 text- mt-1 leading-tight">Likes, replies, The Drop at 10AM, and neighbors going live. No spam.</p>
                  {notifChoice === 'granted' && <p className="text-emerald-300 text- mt-1 font-bold">✓ Granted</p>}
                  {notifChoice === 'denied' && <p className="text-amber-300 text- mt-1 font-bold">Denied. You can enable it later in browser settings.</p>}
                </div>
                {notifChoice !== 'granted' && (
                  <button type="button" onClick={enableNotifications} className="bg-white/10 border border-white/20 text-white text- font-black px-3 py-2 rounded-full hover:bg-white/20 shrink-0">
                    Enable
                  </button>
                )}
              </div>
            </div>

            {!valid && !awaitingEmail && (
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <p className="text-xs font-black text-white/60 uppercase tracking-widest mb-1">Still needed</p>
                <ul className="text-xs text-white/70 space-y-0.5">
                  {missing.map((m,i)=>(<li key={i}>• {m}</li>))}
                  {zipStatus === 'checking' && <li>• Checking your ZIP…</li>}
                </ul>
              </div>
            )}

            <button disabled={loading || !valid || awaitingEmail} type="submit" className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black py-3 rounded-full mt-2">
              {loading ? 'Creating...' : awaitingEmail ? 'Check your email to verify' : valid ? 'Sign up — See Your Area Feed' : 'Fill in every * box to continue'}
            </button>
          </form>
          {msg && <p className="mt-4 text-center text-sm text-white bg-white/10 p-2 rounded-lg break-words">{msg}</p>}
          <p className="mt-6 text-center text-sm text-white/60">Already have an account? <Link href="/login" className="text-white font-bold underline">Sign in</Link></p>
        </div>
      </div>
    </div>
  )
}
