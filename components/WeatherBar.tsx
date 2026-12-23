'use client'
import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from '@/lib/location-context'
import { useLanguage } from '@/lib/language-context'
import { useTranslations } from '@/lib/translations'

const D: Record<string, string> = {
  en: "your area",
  es: "tu zona",
  fr: "votre zone",
  de: "deine Gegend",
  zh: "你的区域",
  ja: "あなたのエリア",
  ko: "당신의 지역",
  pt: "sua região",
  ru: "ваш район",
  ar: "منطقتك",
  hi: "आपका क्षेत्र",
  it: "la tua zona",
  nl: "jouw omgeving",
  tl: "iyong lugar",
  bn: "আপনার এলাকা",
  id: "wilayah Anda",
  vi: "khu vực của bạn",
  th: "พื้นที่ของคุณ",
  sv: "ditt område",
  pl: "twoja okolica",
  tr: "bölgeniz",
  uk: "ваш район",
  el: "η περιοχή σου",
  he: "האזור שלך",
  ur: "آپ کا علاقہ",
  fa: "منطقه شما",
  ms: "kawasan anda",
  ro: "zona ta",
  cs: "vaše oblast",
  hu: "a környéked",
  fi: "alueesi",
  no: "ditt område",
  da: "dit område",
  bg: "вашия район",
  hr: "vaše područje",
  sr: "ваше подручје",
  sk: "vaša oblasť",
  sl: "vaše območje",
  et: "sinu piirkond",
  lv: "jūsu rajons",
  lt: "jūsų rajonas",
  be: "ваш раён",
  ka: "თქვენი უბანი",
  hy: "քո տարածքը",
  az: "əraziniz",
  kk: "сіздің ауданыңыз",
  ky: "сиздин аймак",
  uz: "sizning hududingiz",
  tg: "минтақаи шумо",
  mn: "таны бүс",
  km: "តំបន់របស់អ្នក",
  lo: "ເຂດຂອງທ່ານ",
  my: "သင့်ဧရိယာ",
}

export default function WeatherBar() {
  const { zip: globalZip, city: globalCity } = useLocation()
  const { language } = useLanguage()
  const t = useTranslations()
  const zip = globalZip && globalZip !== 'YOUR NEIGHBORHOOD' ? globalZip : ''
  const [temp, setTemp] = useState<number | null>(null)
  const [desc, setDesc] = useState('')
  const [city, setCity] = useState('')
  const [data, setData] = useState<any>(null)
  const [showDetail, setShowDetail] = useState(false)
  const yourArea = D[language] || D.en
  const toF = (v: any) => v == null ? null : Math.round(Number(v) > 150 ? (Number(v) - 273.15) * 9/5 + 32 : Number(v))

  useEffect(() => {
    if (!showDetail) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [showDetail])

  const load = async () => {
    if (!zip) {
      setCity(globalCity || ''); setDesc(''); setTemp(null); setData(null)
      return
    }
    try {
      const res = await fetch(`/api/weather?zip=${encodeURIComponent(zip)}&lang=${language}`, { cache: 'no-store' }).catch(()=>null)
      if (!res || !res.ok) return
      const d = await res.json()
      setData(d)
      let t_data: any = d?.temp ?? d?.main?.temp ?? null
      if (t_data !== null) {
        if (t_data > 150) t_data = (t_data - 273.15) * 9/5 + 32
        setTemp(Math.round(Number(t_data)))
      }
      setDesc((d?.description || d?.weather?.[0]?.description || '').toLowerCase())
      setCity(d?.city || d?.name || globalCity || '')
    } catch {}
  }

  useEffect(() => {
    load()
    const id = setInterval(load, 300000)
    return () => clearInterval(id)
  }, [zip, globalCity, language])

  const displayCity = city || globalCity || (zip ? zip : yourArea)
  const today = data?.daily?.[0] || null
  const feels = toF(data?.feels_like ?? data?.main?.feels_like)
  const high = toF(today?.high ?? data?.temp_max ?? data?.main?.temp_max)
  const low = toF(today?.low ?? data?.temp_min ?? data?.main?.temp_min)
  const humidity = data?.humidity ?? data?.main?.humidity ?? null
  const wind = data?.wind_speed ?? data?.windSpeed ?? data?.wind?.speed ?? null
  const gusts = data?.windGusts ?? null
  const precip = data?.precipitation ?? null
  const pressure = data?.pressure ?? null
  const alerts: any[] = data?.alerts || []
  const hourly: any[] = data?.hourly || []
  const daily: any[] = data?.daily || []
  const fmtTime = (v: any) => { if (!v) return ''; const dt = new Date(v); return isNaN(dt.getTime()) ? String(v) : dt.toLocaleTimeString([], { hour: 'numeric' }) }
  const fmtClock = (v: any) => { if (!v) return ''; const dt = new Date(v); return isNaN(dt.getTime()) ? String(v) : dt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) }
  const fmtDay = (v: any) => { if (!v) return ''; const dt = new Date(v + 'T12:00:00'); return isNaN(dt.getTime()) ? String(v) : dt.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) }

  return (
    <>
      <div className="bg-black/50 backdrop-blur-2xl rounded-2xl border border-white/10 p-4 cursor-pointer" style={{ pointerEvents: 'auto' }} onClick={() => setShowDetail(true)}>
        <div className="flex items-center justify-between">
          <div className="text-white font-black text-xs tracking-widest">{t.weather?.weather || 'WEATHER'}</div>
          <div className="text-xs bg-green-500 text-black px-2 py-0.5 rounded-full font-black">{t.weather?.live || 'LIVE'}</div>
        </div>
        <div className="flex items-center gap-3 mt-2">
          <div className="text-white text-3xl font-black">{temp !== null ? `${temp}°F` : '--°F'}</div>
          <div className="bg-white text-black text-xs font-black px-3 py-1 rounded-full truncate">{displayCity}</div>
          {alerts.length > 0 && <div className="bg-orange-500 text-black text-xs font-black px-2 py-0.5 rounded-full">⚠ {alerts.length}</div>}
        </div>
        {desc && <div className="text-white/60 text-xs mt-2 capitalize">{desc}</div>}
      </div>

      {showDetail && createPortal(
        <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" style={{ pointerEvents: 'auto' }} onClick={() => setShowDetail(false)}>
          <div className="bg-gradient-to-br from-sky-950 via-zinc-900 to-black border border-white/15 rounded-2xl w-full max-w-md shadow-2xl flex flex-col" style={{ pointerEvents: 'auto', height: '85vh', maxHeight: '85vh' }} onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between p-5 pb-3 shrink-0">
              <div>
                <div className="text-xs font-black tracking-widest text-sky-400">{t.weather?.weather || 'WEATHER'} · {t.weather?.live || 'LIVE'}</div>
                <div className="text-white font-black text-sm mt-1">📍 {displayCity}{zip ? ` · ${zip}` : ''}</div>
              </div>
              <button onClick={() => setShowDetail(false)} className="bg-white/10 text-white w-8 h-8 rounded-full font-black leading-none shrink-0">×</button>
            </div>

            <div className="overflow-y-auto overscroll-contain px-5 flex-1" style={{ WebkitOverflowScrolling: 'touch' } as any} onWheel={e => e.stopPropagation()}>
              <div className="bg-white/10 border border-white/10 rounded-xl p-4 flex items-center gap-4">
                <div className="text-white font-black text-5xl">{temp !== null ? `${temp}°` : '--°'}</div>
                <div className="text-white/70 text-xs leading-relaxed">
                  {desc && <div className="text-white font-bold capitalize text-sm">{desc}</div>}
                  {feels !== null && <div>Feels like {feels}°F</div>}
                  {high !== null && low !== null && <div>H {high}° · L {low}°</div>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                {humidity !== null && <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-white/80">💧 Humidity<div className="text-white font-black text-base mt-1">{humidity}%</div></div>}
                {wind !== null && <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-white/80">💨 Wind<div className="text-white font-black text-base mt-1">{Math.round(wind)} mph{gusts !== null ? ` · gusts ${Math.round(gusts)}` : ''}</div></div>}
                {precip !== null && <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-white/80">🌧 Precipitation<div className="text-white font-black text-base mt-1">{precip} in</div></div>}
                {pressure !== null && <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-white/80">🧭 Pressure<div className="text-white font-black text-base mt-1">{Math.round(pressure)} hPa</div></div>}
                {today?.sunrise && <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-white/80">🌅 Sunrise<div className="text-white font-black text-base mt-1">{fmtClock(today.sunrise)}</div></div>}
                {today?.sunset && <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-white/80">🌇 Sunset<div className="text-white font-black text-base mt-1">{fmtClock(today.sunset)}</div></div>}
              </div>

              {alerts.length > 0 && (
                <div className="space-y-2 mt-4">
                  {alerts.map((a: any, i: number) => (
                    <div key={a.id || i} className="bg-orange-500/10 border border-orange-400/30 rounded-xl p-3">
                      <div className="text-orange-300 font-black text-sm">⚠ {a.event}</div>
                      {a.headline && <div className="text-white/80 text-xs mt-1 leading-relaxed">{a.headline}</div>}
                      {a.expires && <div className="text-white/50 text-xs mt-1">Expires: {new Date(a.expires).toLocaleString()}</div>}
                    </div>
                  ))}
                </div>
              )}

              {hourly.length > 0 && (
                <div className="mt-4">
                  <div className="text-white/60 text-xs font-black tracking-widest mb-2">HOURLY</div>
                  <div className="space-y-1">
                    {hourly.map((h: any, i: number) => (
                      <div key={i} className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs">
                        <div className="text-white font-black w-14 shrink-0">{fmtTime(h.time)}</div>
                        <div className="text-white font-black w-12 shrink-0">{h.temp !== null ? `${Math.round(h.temp)}°` : '--°'}</div>
                        <div className="text-white/60 capitalize flex-1 truncate">{h.description || ''}</div>
                        {h.precipChance !== null && <div className="text-sky-300 shrink-0">💧 {h.precipChance}%</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {daily.length > 0 && (
                <div className="mt-4 pb-2">
                  <div className="text-white/60 text-xs font-black tracking-widest mb-2">7-DAY</div>
                  <div className="space-y-1">
                    {daily.map((d: any, i: number) => (
                      <div key={i} className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs">
                        <div className="text-white font-black w-24 shrink-0">{fmtDay(d.date)}</div>
                        <div className="text-white/60 capitalize flex-1 truncate">{d.description || ''}</div>
                        {d.precipChance !== null && <div className="text-sky-300 shrink-0">💧 {d.precipChance}%</div>}
                        <div className="text-white font-black shrink-0">{d.high !== null ? `${Math.round(d.high)}°` : '--°'} <span className="text-white/50">/ {d.low !== null ? `${Math.round(d.low)}°` : '--°'}</span></div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-2 p-5 pt-3 shrink-0">
              <button onClick={load} className="bg-white/10 text-white text-xs font-black px-3 py-2 rounded-full border border-white/20">↻</button>
              <button onClick={() => setShowDetail(false)} className="flex-1 bg-white text-black text-xs font-black px-3 py-2 rounded-full hover:bg-sky-400 transition">OK</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
