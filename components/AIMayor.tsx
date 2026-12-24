'use client'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from '@/lib/location-context'
import { useLanguage } from '@/lib/language-context'

const D: Record<string, any> = {
  en: { t:"AI MAYOR", gm:"Good morning", ga:"Good afternoon", ge:"Good evening", gn:"Good night", mild:"Mild {T}°F - perfect", hot:"Hot {T}°F", first:"Be the first in {C}", watch:"Watching over {C}" },
  es: { t:"ALCALDE IA", gm:"Buenos días", ga:"Buenas tardes", ge:"Buenas noches", gn:"Buenas noches", mild:"Suave {T}°F", hot:"Calor {T}°F", first:"Sé el primero en {C}", watch:"Vigilando {C}" },
  fr: { t:"MAIRE IA", gm:"Bonjour", ga:"Bon après-midi", ge:"Bonsoir", gn:"Bonne nuit", mild:"Doux {T}°F", hot:"Chaud {T}°F", first:"Premier à {C}", watch:"Veille sur {C}" },
  de: { t:"KI BÜRGERMEISTER", gm:"Guten Morgen", ga:"Guten Tag", ge:"Guten Abend", gn:"Gute Nacht", mild:"Mild {T}°F", hot:"Heiß {T}°F", first:"Erster in {C}", watch:"Wacht über {C}" },
  zh: { t:"AI 市长", gm:"早上好", ga:"下午好", ge:"晚上好", gn:"晚安", mild:"{T}°F 温和", hot:"{T}°F 炎热", first:"第一个在 {C}", watch:"守护 {C}" },
  ja: { t:"AI 市長", gm:"おはよう", ga:"こんにちは", ge:"こんばんは", gn:"おやすみ", mild:"{T}°F 穏やか", hot:"{T}°F 猛暑", first:"{C}で最初に", watch:"{C}を見守り" },
  ko: { t:"AI 시장", gm:"좋은 아침", ga:"좋은 오후", ge:"좋은 저녁", gn:"안녕히 주무세요", mild:"{T}°F 온화", hot:"{T}°F 더움", first:"{C}에서 첫 번째", watch:"{C} 지키는 중" },
  pt: { t:"PREFEITO IA", gm:"Bom dia", ga:"Boa tarde", ge:"Boa noite", gn:"Boa noite", mild:"Ameno {T}°F", hot:"Quente {T}°F", first:"Primeiro em {C}", watch:"Vigiando {C}" },
  ru: { t:"ИИ МЭР", gm:"Доброе утро", ga:"Добрый день", ge:"Добрый вечер", gn:"Спокойной ночи", mild:"Мягко {T}°F", hot:"Жарко {T}°F", first:"Первый в {C}", watch:"Наблюдает за {C}" },
  ar: { t:"العمدة الذكي", gm:"صباح الخير", ga:"مساء الخير", ge:"مساء الخير", gn:"تصبح على خير", mild:"معتدل {T}°F", hot:"حار {T}°F", first:"أول في {C}", watch:"يراقب {C}" },
  hi: { t:"AI मेयर", gm:"सुप्रभात", ga:"नमस्ते", ge:"शुभ संध्या", gn:"शुभ रात्रि", mild:"हल्का {T}°F", hot:"गर्म {T}°F", first:"{C} में पहले", watch:"{C} पर नजर" },
  it: { t:"SINDACO IA", gm:"Buongiorno", ga:"Buon pomeriggio", ge:"Buonasera", gn:"Buonanotte", mild:"Mite {T}°F", hot:"Caldo {T}°F", first:"Primo a {C}", watch:"Veglia su {C}" },
  nl: { t:"AI BURGEMEESTER", gm:"Goedemorgen", ga:"Goedemiddag", ge:"Goedenavond", gn:"Goedenacht", mild:"Mild {T}°F", hot:"Heet {T}°F", first:"Eerste in {C}", watch:"Waakt over {C}" },
  tl: { t:"AI MAYOR", gm:"Magandang umaga", ga:"Magandang hapon", ge:"Magandang gabi", gn:"Magandang gabi", mild:"Mild {T}°F", hot:"Mainit {T}°F", first:"Una sa {C}", watch:"Binabantayan ang {C}" },
  bn: { t:"AI মেয়র", gm:"সুপ্রভাত", ga:"শুভ অপরাহ্ন", ge:"শুভ সন্ধ্যা", gn:"শুভ রাত্রি", mild:"মৃদু {T}°F", hot:"গরম {T}°F", first:"{C} এ প্রথম", watch:"{C} দেখছে" },
  id: { t:"WALIKOTA AI", gm:"Selamat pagi", ga:"Selamat siang", ge:"Selamat sore", gn:"Selamat malam", mild:"Sejuk {T}°F", hot:"Panas {T}°F", first:"Pertama di {C}", watch:"Menjaga {C}" },
  vi: { t:"THỊ TRƯỞNG AI", gm:"Chào buổi sáng", ga:"Chào buổi chiều", ge:"Chào buổi tối", gn:"Chúc ngủ ngon", mild:"Mát {T}°F", hot:"Nóng {T}°F", first:"Đầu tiên ở {C}", watch:"Canh {C}" },
  th: { t:"นายก AI", gm:"อรุณสวัสดิ์", ga:"สวัสดีตอนบ่าย", ge:"สวัสดีตอนเย็น", gn:"ราตรีสวัสดิ์", mild:"{T}°F ดี", hot:"{T}°F ร้อน", first:"คนแรกใน {C}", watch:"เฝ้าดู {C}" },
  sv: { t:"AI BORGMÄSTARE", gm:"God morgon", ga:"God eftermiddag", ge:"God kväll", gn:"God natt", mild:"Milt {T}°F", hot:"Varmt {T}°F", first:"Först i {C}", watch:"Vakar över {C}" },
  pl: { t:"BURMISTRZ AI", gm:"Dzień dobry", ga:"Dzień dobry", ge:"Dobry wieczór", gn:"Dobranoc", mild:"Łagodnie {T}°F", hot:"Gorąco {T}°F", first:"Pierwszy w {C}", watch:"Czuwa nad {C}" },
  tr: { t:"AI BAŞKAN", gm:"Günaydın", ga:"Tünaydın", ge:"İyi akşamlar", gn:"İyi geceler", mild:"Ilık {T}°F", hot:"Sıcak {T}°F", first:"{C}'de ilk", watch:"{C}'yi izliyor" },
  uk: { t:"ШІ МЕР", gm:"Доброго ранку", ga:"Добрий день", ge:"Добрий вечір", gn:"Надобраніч", mild:"М'яко {T}°F", hot:"Спекотно {T}°F", first:"Перший у {C}", watch:"Стежить за {C}" },
  el: { t:"ΔΗΜΑΡΧΟΣ AI", gm:"Καλημέρα", ga:"Καλό απόγευμα", ge:"Καλησπέρα", gn:"Καληνύχτα", mild:"Ήπιο {T}°F", hot:"Ζεστό {T}°F", first:"Πρώτος στο {C}", watch:"Φυλάει το {C}" },
  he: { t:"ראש עיר AI", gm:"בוקר טוב", ga:"צהריים טובים", ge:"ערב טוב", gn:"לילה טוב", mild:"נעים {T}°F", hot:"חם {T}°F", first:"ראשון ב{C}", watch:"שומר על {C}" },
  ur: { t:"AI میئر", gm:"صبح بخیر", ga:"دوپہر بخیر", ge:"شام بخیر", gn:"شب بخیر", mild:"معتدل {T}°F", hot:"گرم {T}°F", first:"{C} میں پہلا", watch:"{C} دیکھ رہا ہے" },
  fa: { t:"شهردار AI", gm:"صبح بخیر", ga:"عصر بخیر", ge:"عصر بخیر", gn:"شب بخیر", mild:"ملایم {T}°F", hot:"گرم {T}°F", first:"اولین در {C}", watch:"مراقب {C}" },
  ms: { t:"DATUK AI", gm:"Selamat pagi", ga:"Selamat petang", ge:"Selamat petang", gn:"Selamat malam", mild:"Mild {T}°F", hot:"Panas {T}°F", first:"Pertama di {C}", watch:"Menjaga {C}" },
  ro: { t:"PRIMAR AI", gm:"Bună dimineața", ga:"Bună ziua", ge:"Bună seara", gn:"Noapte bună", mild:"Blând {T}°F", hot:"Cald {T}°F", first:"Primul în {C}", watch:"Veghează {C}" },
  cs: { t:"STAROSTA AI", gm:"Dobré ráno", ga:"Dobré odpoledne", ge:"Dobrý večer", gn:"Dobrou noc", mild:"Mírně {T}°F", hot:"Horko {T}°F", first:"První v {C}", watch:"Hlídá {C}" },
  hu: { t:"AI POLGÁRMESTER", gm:"Jó reggelt", ga:"Jó napot", ge:"Jó estét", gn:"Jó éjt", mild:"Enyhe {T}°F", hot:"Forró {T}°F", first:"Első {C}-ben", watch:"Őrzi {C}" },
  fi: { t:"AI PORMESTARI", gm:"Hyvää huomenta", ga:"Hyvää iltapäivää", ge:"Hyvää iltaa", gn:"Hyvää yötä", mild:"Lauha {T}°F", hot:"Kuuma {T}°F", first:"Ensimmäinen {C}", watch:"Vartioi {C}" },
  no: { t:"AI ORDFØRER", gm:"God morgen", ga:"God ettermiddag", ge:"God kveld", gn:"God natt", mild:"Mild {T}°F", hot:"Varm {T}°F", first:"Først i {C}", watch:"Vokter {C}" },
  da: { t:"AI BORGMESTER", gm:"Godmorgen", ga:"Godeftermiddag", ge:"Godaften", gn:"Godnat", mild:"Mild {T}°F", hot:"Varm {T}°F", first:"Først i {C}", watch:"Vogter {C}" },
  bg: { t:"КМЕТ AI", gm:"Добро утро", ga:"Добър ден", ge:"Добър вечер", gn:"Лека нощ", mild:"Меко {T}°F", hot:"Горещо {T}°F", first:"Първи в {C}", watch:"Пази {C}" },
  hr: { t:"GRADONAČELNIK AI", gm:"Dobro jutro", ga:"Dobar dan", ge:"Dobra večer", gn:"Laku noć", mild:"Blago {T}°F", hot:"Vruće {T}°F", first:"Prvi u {C}", watch:"Čuva {C}" },
  sr: { t:"ГРАДОНАЧЕЛНИК AI", gm:"Добро јутро", ga:"Добар дан", ge:"Добро вече", gn:"Лаку ноћ", mild:"Благо {T}°F", hot:"Вруће {T}°F", first:"Први у {C}", watch:"Чува {C}" },
  sk: { t:"STAROSTA AI", gm:"Dobré ráno", ga:"Dobrý deň", ge:"Dobrý večer", gn:"Dobrú noc", mild:"Mierne {T}°F", hot:"Horúco {T}°F", first:"Prvý v {C}", watch:"Stráži {C}" },
  sl: { t:"ŽUPAN AI", gm:"Dobro jutro", ga:"Dober dan", ge:"Dober večer", gn:"Lahko noč", mild:"Milo {T}°F", hot:"Vroče {T}°F", first:"Prvi v {C}", watch:"Čuva {C}" },
  et: { t:"LINNAPEA AI", gm:"Tere hommikust", ga:"Tere päevast", ge:"Tere õhtust", gn:"Head ööd", mild:"Mahe {T}°F", hot:"Kuum {T}°F", first:"Esimene {C}", watch:"Valvab {C}" },
  lv: { t:"MĒRS AI", gm:"Labrīt", ga:"Labdien", ge:"Labvakar", gn:"Ar labu nakti", mild:"Maigs {T}°F", hot:"Karsts {T}°F", first:"Pirmais {C}", watch:"Sargā {C}" },
  lt: { t:"MERAS AI", gm:"Labas rytas", ga:"Laba diena", ge:"Labas vakaras", gn:"Labanakt", mild:"Švelnus {T}°F", hot:"Karšta {T}°F", first:"Pirmas {C}", watch:"Saugo {C}" },
  be: { t:"МЭР ШІ", gm:"Добрай раніцы", ga:"Добры дзень", ge:"Добры вечар", gn:"Дабранач", mild:"Мякка {T}°F", hot:"Гарача {T}°F", first:"Першы ў {C}", watch:"Сочиць за {C}" },
  ka: { t:"AI მერი", gm:"დილა მშვიდობისა", ga:"შუადღე მშვიდობისა", ge:"საღამო მშვიდობისა", gn:"ღამე მშვიდობისა", mild:"რბილი {T}°F", hot:"ცხელი {T}°F", first:"პირველი {C}-ში", watch:"იცავს {C}-ს" },
  hy: { t:"AI ՔԱՂԱՔԱՊԵՏ", gm:"Բարի լույս", ga:"Բարի օր", ge:"Բարի երեկո", gn:"Բարի գիշեր", mild:"Մեղմ {T}°F", hot:"Տաք {T}°F", first:"Առաջինը {C}-ում", watch:"Հսկում է {C}-ն" },
  az: { t:"AI BƏLƏDIYYƏ", gm:"Sabahınız xeyir", ga:"Günortanız xeyir", ge:"Axşamınız xeyir", gn:"Gecəniz xeyrə", mild:"Mülayim {T}°F", hot:"İsti {T}°F", first:"{C}-də birinci", watch:"{C}-ni qoruyur" },
  kk: { t:"AI ӘКІМ", gm:"Қайырлы таң", ga:"Қайырлы күн", ge:"Қайырлы кеш", gn:"Қайырлы түн", mild:"Жұмсақ {T}°F", hot:"Ыстық {T}°F", first:"{C}-да бірінші", watch:"{C}-ны бақылайды" },
  ky: { t:"AI АКИМ", gm:"Кутман таң", ga:"Кутман күн", ge:"Кутман кеч", gn:"Кутман түн", mild:"Жумшак {T}°F", hot:"Ысык {T}°F", first:"{C}-да биринчи", watch:"{C}-ны кайтарат" },
  uz: { t:"AI HOKIM", gm:"Xayrli tong", ga:"Xayrli kun", ge:"Xayrli kech", gn:"Xayrli tun", mild:"Yumshoq {T}°F", hot:"Issiq {T}°F", first:"{C}-da birinchi", watch:"{C}-ni kuzatmoqda" },
  tg: { t:"AI ШАҲРДОР", gm:"Субҳи хайр", ga:"Рӯзи хайр", ge:"Шоми хайр", gn:"Шаби хайр", mild:"Мулоим {T}°F", hot:"Гарм {T}°F", first:"Аввал дар {C}", watch:"{C}-ро муҳофизат мекунад" },
  mn: { t:"AI ДАРГА", gm:"Өглөөний мэнд", ga:"Өдрийн мэнд", ge:"Оройн мэнд", gn:"Шөнийн мэнд", mild:"Зөөлөн {T}°F", hot:"Халуун {T}°F", first:"{C}-д анхны", watch:"{C}-г харж байна" },
  km: { t:"អភិបាល AI", gm:"អរុណសួស្តី", ga:"ទិវាសួស្តី", ge:"សាយ័ណ្ហសួស្តី", gn:"រាត្រីសួស្តី", mild:"{T}°F ស្រាល", hot:"{T}°F ក្តៅ", first:"ដំបូងនៅ {C}", watch:"เฝ้า {C}" },
  lo: { t:"ເຈົ້າເມືອງ AI", gm:"ສະບາຍດີຕອນເຊົ້າ", ga:"ສະບາຍດີຕອນບ່າຍ", ge:"ສະບາຍດີຕອນແລງ", gn:"ຝັນດີ", mild:"{T}°F ອ່ອນ", hot:"{T}°F ຮ້ອນ", first:"ທຳອິດໃນ {C}", watch:"ເຝົ້າ {C}" },
  my: { t:"AI မြို့တော်ဝန်", gm:"မင်္ဂလာနံနက်ခင်း", ga:"မင်္ဂလာနေ့လည်ခင်း", ge:"မင်္ဂလာညချမ်း", gn:"မင်္ဂလာညချမ်း", mild:"{T}°F သာယာ", hot:"{T}°F ပူ", first:"{C} တွင် ပထမဆုံး", watch:"{C} ကို စောင့်ကြည့်" },
}

export default function AIMayor() {
  const { zip, city } = useLocation()
  const { language } = useLanguage()
  const dict = D[language] || D.en
  const effCity = city || zip || 'LOCAL'
  const [parts, setParts] = useState<any>(null)
  const [showDetail, setShowDetail] = useState(false)

  useEffect(() => {
    const run = async () => {
      const h = new Date().getHours()
      let g = dict.gm
      if (h >= 12 && h < 17) g = dict.ga
      else if (h >= 17 && h < 21) g = dict.ge
      else if (h >= 21 || h < 5) g = dict.gn
      const w = await fetch(`/api/weather?zip=${zip || effCity}`).then(r=>r.json()).catch(()=>({temp:65}))
      const tt = w?.temp ? Math.round(w.temp) : 65
      const tempStr = tt >= 85 ? dict.hot.replace('{T}', String(tt)) : dict.mild.replace('{T}', String(tt))
      const date = new Date().toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'short' })
      setParts({
        greeting: `${g}, ${effCity}`,
        weather: tempStr,
        temp: tt,
        desc: w?.description || w?.weather?.[0]?.main || '',
        first: dict.first.replace('{C}', effCity),
        date,
        watch: dict.watch.replace('{C}', effCity),
      })
    }
    run()
  }, [effCity, zip, language, dict])

  useEffect(()=>{
    if(!showDetail) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return ()=>{ document.body.style.overflow = prev }
  },[showDetail])

  // Tap a button, words land in the center post box, cursor ready.
  const startPost = (category: string, text: string) => {
    window.dispatchEvent(new CustomEvent('sss:compose', { detail: { category, text } }))
    const box = document.querySelector<HTMLTextAreaElement>('textarea')
    if (box) {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set
      setter?.call(box, text)
      box.dispatchEvent(new Event('input', { bubbles: true }))
      box.scrollIntoView({ behavior: 'smooth', block: 'center' })
      setTimeout(()=>{ box.focus(); box.setSelectionRange(text.length, text.length) }, 350)
    }
  }

  const actions = [
    { icon:'👋', label:'Say hi',        cat:'Community', text:`Hi neighbors! I'm near ` },
    { icon:'🙋', label:'I need help',   cat:'Need',      text:`Hi neighbors, I need help with ` },
    { icon:'🤝', label:'I can help',    cat:'Offer',     text:`Hi neighbors, I can help with ` },
    { icon:'🐾', label:'Lost pet',      cat:'Lost Pet',  text:`Lost pet near ` },
    { icon:'🎉', label:'Local event',   cat:'Event',     text:`Happening near ${effCity}: ` },
    { icon:'🛒', label:'For sale / Free', cat:'Marketplace', text:`For sale near ${effCity}: ` },
  ]

  if (!parts) return (
    <div className="bg-gradient-to-r from-purple-600/20 to-blue-600/20 rounded-2xl p-4 border border-white/10">
      <div className="text-purple-300 font-black text-xs">{dict.t} • LIVE • {effCity.toUpperCase()}</div>
      <div className="text-white text-sm mt-1">...</div>
    </div>
  )

  return (
    <>
      <div className="bg-gradient-to-br from-purple-600/25 via-blue-600/15 to-transparent rounded-2xl p-5 border border-white/10" style={{ pointerEvents:'auto' }}>
        <div className="flex items-center justify-between">
          <div className="text-purple-300 font-black text-xs tracking-widest">🏛 {dict.t} • LIVE</div>
          <button onClick={()=>setShowDetail(true)} className="text-white/40 hover:text-white text-xs font-black">ⓘ</button>
        </div>

        <div className="text-white font-black text-xl mt-2 leading-tight">{parts.greeting} 👋</div>
        <div className="text-white/70 text-sm mt-1">This is your private block{zip ? ` • ${zip}` : ''}. People near you, not the whole internet.</div>

        <div className="flex flex-wrap gap-2 mt-3">
          <span className="bg-white/10 text-white/80 text-xs font-bold px-2.5 py-1 rounded-full">🌡 {parts.weather}{parts.desc ? ` • ${parts.desc}` : ''}</span>
          <span className="bg-white/10 text-white/80 text-xs font-bold px-2.5 py-1 rounded-full">📅 {parts.date}</span>
          <span className="bg-white/10 text-white/80 text-xs font-bold px-2.5 py-1 rounded-full">👀 {parts.watch}</span>
        </div>

        <div className="text-white font-black text-sm mt-4">Tap one to start:</div>
        <div className="grid grid-cols-3 gap-2 mt-2">
          {actions.map(a=>(
            <button key={a.label} onClick={()=>startPost(a.cat, a.text)}
              className="bg-white/10 hover:bg-purple-500/40 border border-white/15 hover:border-purple-300/50 text-white text-xs font-black rounded-xl px-2 py-3 transition active:scale-95">
              <span className="block text-lg leading-none mb-1">{a.icon}</span>{a.label}
            </button>
          ))}
        </div>

        <div className="text-white/50 text-xs mt-3">No exact address needed, just your cross streets. Faith welcome. Respect required.</div>
        <div className="text-purple-200 font-black text-xs mt-1">Speak Freely. Love Your Neighbor.</div>
      </div>

      {showDetail && createPortal(
        <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" style={{ pointerEvents:'auto' }} onClick={()=>setShowDetail(false)}>
          <div className="bg-gradient-to-br from-purple-950 via-zinc-900 to-black border border-white/15 rounded-2xl w-full max-w-md shadow-2xl flex flex-col" style={{ pointerEvents:'auto', height:'85vh', maxHeight:'85vh' }} onClick={e=>e.stopPropagation()}>
            <div className="p-5 pb-3 shrink-0">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-black tracking-widest text-purple-300">🏛 {dict.t} • LIVE</div>
                  <div className="text-white font-black text-lg mt-1">{parts.greeting}</div>
                </div>
                <button onClick={()=>setShowDetail(false)} className="bg-white/10 text-white w-8 h-8 rounded-full font-black leading-none shrink-0">×</button>
              </div>
            </div>
            <div className="overflow-y-auto overscroll-contain px-5 flex-1 text-sm text-white/80 space-y-3" style={{ WebkitOverflowScrolling:'touch' } as any} onWheel={e=>e.stopPropagation()}>
              <div>📍 {effCity}{zip ? ` • ${zip}` : ''} — this briefing is for your area.</div>
              <div>🌡 {parts.temp}°F in {effCity}{parts.desc ? ` • ${parts.desc}` : ''}</div>
              <div>📅 {new Date().toLocaleDateString(language, { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</div>
              <div>👀 {parts.watch} — weather, emergencies, and new posts near {effCity}.</div>
              <div>✍ {parts.first} — tap a button on the Mayor card and your post is started for you.</div>
              <div className="text-white/60">No exact address needed, just your cross streets. No robots. No shadowbans. Faith welcome. Respect required.</div>
              <div className="text-purple-200 font-black">Speak Freely. Love Your Neighbor.</div>
            </div>
            <div className="p-5 pt-3 shrink-0">
              <button onClick={()=>setShowDetail(false)} className="w-full bg-white text-black text-xs font-black px-3 py-2 rounded-full hover:bg-purple-300 transition">OK</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
