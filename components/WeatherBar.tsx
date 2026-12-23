'use client'
import { useState, useEffect } from 'react'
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
  const zip = globalZip && globalZip!== 'YOUR NEIGHBORHOOD'? globalZip : ''
  const [temp, setTemp] = useState<number | null>(null)
  const [desc, setDesc] = useState('')
  const [city, setCity] = useState('')
  const [extra, setExtra] = useState<any>({})
  const [open, setOpen] = useState<string | null>(null)
  const yourArea = D[language] || D.en
  const toggle = (k: string) => setOpen(open === k ? null : k)
  const toF = (v: any) => v == null ? null : Math.round(Number(v) > 150 ? (Number(v) - 273.15) * 9/5 + 32 : Number(v))

  const load = async () => {
    if (!zip) {
      setCity(globalCity || '')
      setDesc('')
      setTemp(null)
      setExtra({})
      return
    }
    try {
      const res = await fetch(`/api/weather?zip=${encodeURIComponent(zip)}&lang=${language}`, { cache: 'no-store' }).catch(()=>null)
      if (!res ||!res.ok) return
      const data = await res.json()
      let t_data: any = data?.temp?? data?.main?.temp?? null
      if (t_data!== null) {
        if (t_data > 150) t_data = (t_data - 273.15) * 9/5 + 32
        setTemp(Math.round(Number(t_data)))
      }
      setDesc((data?.description || data?.weather?.[0]?.description || '').toLowerCase())
      setCity(data?.city || data?.name || globalCity || '')
      setExtra({
        feels: toF(data?.feels_like ?? data?.main?.feels_like),
        high: toF(data?.temp_max ?? data?.main?.temp_max),
        low: toF(data?.temp_min ?? data?.main?.temp_min),
        humidity: data?.humidity ?? data?.main?.humidity ?? null,
        wind: data?.wind_speed ?? data?.wind?.speed ?? null,
      })
    } catch {}
  }

  useEffect(() => {
    load()
    const id = setInterval(load, 300000)
    return () => clearInterval(id)
  }, [zip, globalCity, language])

  const displayCity = city || globalCity || (zip? zip : yourArea)

  return (
    <div className="bg-black/50 backdrop-blur-2xl rounded-2xl border border-white/10 p-4">
      <div className="flex items-center justify-between">
        <button onClick={() => toggle('weather')} className="text-white font-black text-xs tracking-widest text-left">
          {t.weather?.weather || 'WEATHER'} {open === 'weather' ? '▴' : '▾'}
        </button>
        <button onClick={() => toggle('live')} className="text- bg-green-500 text-black px-2 py-0.5 rounded-full font-black">
          {t.weather?.live || 'LIVE'}
        </button>
      </div>

      <div className="flex items-center gap-3 mt-2">
        <button onClick={() => toggle('temp')} className="text-white text-3xl font-black text-left">
          {temp!== null? `${temp}°F` : '--°F'}
        </button>
        <button onClick={() => toggle('city')} className="bg-white text-black text-xs font-black px-3 py-1 rounded-full truncate max-w-">
          {displayCity}
        </button>
      </div>

      {desc && (
        <button onClick={() => toggle('desc')} className="block text-left text-white/60 text-xs mt-2 capitalize hover:text-white">
          {desc} {open === 'desc' ? '▴' : '▾'}
        </button>
      )}

      {open === 'weather' && (
        <div className="text-white/80 text-xs mt-3 space-y-1">
          <div>🌤 {displayCity}{zip ? ` • ${zip}` : ''}</div>
          <div>{temp !== null ? `${temp}°F` : '--°F'}{desc ? ` • ${desc}` : ''}</div>
          {extra.feels !== null && extra.feels !== undefined && <div>Feels like: {extra.feels}°F</div>}
          {extra.high !== null && extra.high !== undefined && <div>High: {extra.high}°F</div>}
          {extra.low !== null && extra.low !== undefined && <div>Low: {extra.low}°F</div>}
          {extra.humidity !== null && extra.humidity !== undefined && <div>💧 Humidity: {extra.humidity}%</div>}
          {extra.wind !== null && extra.wind !== undefined && <div>💨 Wind: {extra.wind} mph</div>}
        </div>
      )}

      {open === 'live' && (
        <div className="text-white/80 text-xs mt-3 space-y-1">
          <div>🟢 {t.weather?.live || 'LIVE'} weather for {displayCity}</div>
          <div>Updates every 5 minutes.</div>
          <button onClick={load} className="bg-white/10 text-white px-3 py-1 rounded-full font-black">Refresh now</button>
        </div>
      )}

      {open === 'temp' && (
        <div className="text-white/80 text-xs mt-3 space-y-1">
          <div>🌡 Now: {temp !== null ? `${temp}°F` : '--°F'} in {displayCity}</div>
          {extra.feels !== null && extra.feels !== undefined && <div>Feels like: {extra.feels}°F</div>}
          {extra.high !== null && extra.high !== undefined && <div>High today: {extra.high}°F</div>}
          {extra.low !== null && extra.low !== undefined && <div>Low today: {extra.low}°F</div>}
        </div>
      )}

      {open === 'city' && (
        <div className="text-white/80 text-xs mt-3 space-y-1">
          <div>📍 {displayCity}</div>
          {zip && <div>ZIP: {zip}</div>}
          <div>Weather shown is for this area.</div>
        </div>
      )}

      {open === 'desc' && (
        <div className="text-white/80 text-xs mt-3 space-y-1 capitalize">
          <div>{desc} in {displayCity}</div>
          {extra.humidity !== null && extra.humidity !== undefined && <div className="normal-case">💧 Humidity: {extra.humidity}%</div>}
          {extra.wind !== null && extra.wind !== undefined && <div className="normal-case">💨 Wind: {extra.wind} mph</div>}
        </div>
      )}
    </div>
  )
}
