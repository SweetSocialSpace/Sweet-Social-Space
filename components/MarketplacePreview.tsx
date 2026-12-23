'use client'
import { useEffect, useState } from 'react'
import { useLocation } from '@/lib/location-context'
import { useLanguage } from '@/lib/language-context'
import { createClient } from '@/lib/supabase/client'

const D: Record<string, any> = {
  en: { marketplace:"🛒 Marketplace", loading:"Loading...", near:"Near", live:"Live", highway:"Information Highway: Local + External Sources", scanningData:"Scanning marketplace data...", scanningLocal:"Scanning local deals...", dealsIn:"Local Deals in", local:"Local", available:"Available" },
  es: { marketplace:"🛒 Mercado", loading:"Cargando...", near:"Cerca", live:"En Vivo", highway:"Autopista Información: Fuentes Locales + Externas", scanningData:"Escaneando datos del mercado...", scanningLocal:"Escaneando ofertas locales...", dealsIn:"Ofertas Locales en", local:"Local", available:"Disponible" },
  fr: { marketplace:"🛒 Marché", loading:"Chargement...", near:"Près", live:"Direct", highway:"Autoroute Info: Sources Locales + Externes", scanningData:"Analyse données marché...", scanningLocal:"Analyse offres locales...", dealsIn:"Offres Locales à", local:"Local", available:"Disponible" },
  de: { marketplace:"🛒 Marktplatz", loading:"Laden...", near:"Nahe", live:"Live", highway:"Infobahn: Lokale + Externe Quellen", scanningData:"Marktplatzdaten scannen...", scanningLocal:"Lokale Angebote scannen...", dealsIn:"Lokale Angebote in", local:"Lokal", available:"Verfügbar" },
  zh: { marketplace:"🛒 市场", loading:"加载中...", near:"附近", live:"实时", highway:"信息高速公路：本地+外部来源", scanningData:"扫描市场数据...", scanningLocal:"扫描本地优惠...", dealsIn:"本地优惠", local:"本地", available:"可用" },
  ja: { marketplace:"🛒 マーケットプレイス", loading:"読み込み中...", near:"付近", live:"ライブ", highway:"情報ハイウェイ：ローカル+外部ソース", scanningData:"マーケットデータをスキャン中...", scanningLocal:"ローカルお得情報をスキャン中...", dealsIn:"ローカルお得情報", local:"ローカル", available:"利用可能" },
  ko: { marketplace:"🛒 마켓플레이스", loading:"로드 중...", near:"근처", live:"라이브", highway:"情報 고속도로: 로컬 + 외부 소스", scanningData:"마켓 데이터 스캔 중...", scanningLocal:"로컬 특가 스캔 중...", dealsIn:"로컬 특가", local:"로컬", available:"이용 가능" },
  pt: { marketplace:"🛒 Mercado", loading:"Carregando...", near:"Perto", live:"Ao Vivo", highway:"Rodovia Informação: Fontes Locais + Externas", scanningData:"Escaneando dados do mercado...", scanningLocal:"Escaneando ofertas locais...", dealsIn:"Ofertas Locais em", local:"Local", available:"Disponível" },
  ru: { marketplace:"🛒 Маркетплейс", loading:"Загрузка...", near:"Рядом", live:"Эфир", highway:"Инфо-магистраль: Локальные + Внешние Источники", scanningData:"Сканирование данных маркетплейса...", scanningLocal:"Сканирование локальных сделок...", dealsIn:"Локальные Сделки в", local:"Локально", available:"Доступно" },
  ar: { marketplace:"🛒 السوق", loading:"جاري التحميل...", near:"بالقرب", live:"مباشر", highway:"طريق المعلومات: مصادر محلية + خارجية", scanningData:"مسح بيانات السوق...", scanningLocal:"مسح العروض المحلية...", dealsIn:"عروض محلية في", local:"محلي", available:"متاح" },
  hi: { marketplace:"🛒 मार्केटप्लेस", loading:"लोड हो रहा...", near:"निकट", live:"लाइव", highway:"सूचना हाईवे: स्थानीय + बाहरी स्रोत", scanningData:"मार्केटप्लेस डेटा स्कैन...", scanningLocal:"स्थानीय डील स्कैन...", dealsIn:"स्थानीय डील", local:"स्थानीय", available:"उपलब्ध" },
  it: { marketplace:"🛒 Marketplace", loading:"Caricamento...", near:"Vicino", live:"Live", highway:"Autostrada Info: Fonti Locali + Esterne", scanningData:"Scansione dati marketplace...", scanningLocal:"Scansione offerte locali...", dealsIn:"Offerte Locali a", local:"Locale", available:"Disponibile" },
  nl: { marketplace:"🛒 Marktplaats", loading:"Laden...", near:"Dichtbij", live:"Live", highway:"Informatiesnelweg: Lokale + Externe Bronnen", scanningData:"Marktplaatsdata scannen...", scanningLocal:"Lokale deals scannen...", dealsIn:"Lokale Deals in", local:"Lokaal", available:"Beschikbaar" },
  tl: { marketplace:"🛒 Marketplace", loading:"Naglo-load...", near:"Malapit", live:"Live", highway:"Information Highway: Local + External Sources", scanningData:"Ini-scan marketplace data...", scanningLocal:"Ini-scan local deals...", dealsIn:"Local Deals sa", local:"Local", available:"Available" },
  bn: { marketplace:"🛒 মার্কেটপ্লেস", loading:"লোড হচ্ছে...", near:"কাছে", live:"লাইভ", highway:"তথ্য মহাসড়ক: স্থানীয় + বাহ্যিক উৎস", scanningData:"মার্কেটপ্লেস ডেটা স্ক্যান হচ্ছে...", scanningLocal:"স্থানীয় ডিল স্ক্যান...", dealsIn:"স্থানীয় ডিল", local:"স্থানীয়", available:"উপলব্ধ" },
  id: { marketplace:"🛒 Pasar", loading:"Memuat...", near:"Dekat", live:"Live", highway:"Jalan Tol Informasi: Sumber Lokal + Eksternal", scanningData:"Memindai data marketplace...", scanningLocal:"Memindai penawaran lokal...", dealsIn:"Penawaran Lokal di", local:"Lokal", available:"Tersedia" },
  vi: { marketplace:"🛒 Chợ", loading:"Đang tải...", near:"Gần", live:"Trực tiếp", highway:"Cao tốc Thông tin: Nguồn Địa phương + Bên ngoài", scanningData:"Quét dữ liệu chợ...", scanningLocal:"Quét ưu đãi địa phương...", dealsIn:"Ưu Đãi Địa Phương tại", local:"Địa phương", available:"Có sẵn" },
  th: { marketplace:"🛒 ตลาด", loading:"กำลังโหลด...", near:"ใกล้", live:"ไลฟ์", highway:"ทางด่วนข้อมูล: แหล่งท้องถิ่น + ภายนอก", scanningData:"กำลังสแกนข้อมูลตลาด...", scanningLocal:"กำลังสแกนดีลท้องถิ่น...", dealsIn:"ดีลท้องถิ่นใน", local:"ท้องถิ่น", available:"มีจำหน่าย" },
  sv: { marketplace:"🛒 Marknadsplats", loading:"Laddar...", near:"Nära", live:"Live", highway:"Informationsmotorväg: Lokala + Externa Källor", scanningData:"Skannar marknadsdata...", scanningLocal:"Skannar lokala erbjudanden...", dealsIn:"Lokala Erbjudanden i", local:"Lokal", available:"Tillgänglig" },
  pl: { marketplace:"🛒 Rynek", loading:"Ładowanie...", near:"Blisko", live:"Live", highway:"Autostrada Informacji: Źródła Lokalne + Zewnętrzne", scanningData:"Skanowanie danych rynku...", scanningLocal:"Skanowanie lokalnych okazji...", dealsIn:"Lokalne Okazje w", local:"Lokalnie", available:"Dostępne" },
  tr: { marketplace:"🛒 Pazaryeri", loading:"Yükleniyor...", near:"Yakın", live:"Canlı", highway:"Bilgi Otoyolu: Yerel + Harici Kaynaklar", scanningData:"Pazaryeri verileri taranıyor...", scanningLocal:"Yerel fırsatlar taranıyor...", dealsIn:"Yerel Fırsatlar", local:"Yerel", available:"Mevcut" },
  uk: { marketplace:"🛒 Маркетплейс", loading:"Завантаження...", near:"Поруч", live:"Ефір", highway:"Інфо-магістраль: Локальні + Зовнішні Джерела", scanningData:"Сканування даних маркетплейсу...", scanningLocal:"Сканування локальних угод...", dealsIn:"Локальні Угоди в", local:"Локально", available:"Доступно" },
  el: { marketplace:"🛒 Αγορά", loading:"Φόρτωση...", near:"Κοντά", live:"Ζωντανά", highway:"Λεωφόρος Πληροφοριών: Τοπικές + Εξωτερικές Πηγές", scanningData:"Σάρωση δεδομένων αγοράς...", scanningLocal:"Σάρωση τοπικών προσφορών...", dealsIn:"Τοπικές Προσφορές σε", local:"Τοπικό", available:"Διαθέσιμο" },
  he: { marketplace:"🛒 שוק", loading:"טוען...", near:"ליד", live:"חי", highway:"כביש מידע: מקורות מקומיים + חיצוניים", scanningData:"סורק נתוני שוק...", scanningLocal:"סורק עסקאות מקומיות...", dealsIn:"עסקאות מקומיות ב", local:"מקומי", available:"זמין" },
  ur: { marketplace:"🛒 مارکیٹ پلیس", loading:"لوڈ ہو رہا...", near:"قریب", live:"لائیو", highway:"انفارمیشن ہائی وے: مقامی + بیرونی ذرائع", scanningData:"مارکیٹ پلیس ڈیٹا اسکین...", scanningLocal:"مقامی ڈیلز اسکین...", dealsIn:"مقامی ڈیلز", local:"مقامی", available:"دستیاب" },
  fa: { marketplace:"🛒 بازار", loading:"در حال بارگذاری...", near:"نزدیک", live:"زنده", highway:"بزرگراه اطلاعات: منابع محلی + خارجی", scanningData:"اسکن دادههای بازار...", scanningLocal:"اسکن معاملات محلی...", dealsIn:"معاملات محلی در", local:"محلی", available:"موجود" },
  ms: { marketplace:"🛒 Pasaran", loading:"Memuatkan...", near:"Dekat", live:"Live", highway:"Lebuh Raya Maklumat: Sumber Tempatan + Luaran", scanningData:"Mengimbas data pasaran...", scanningLocal:"Mengimbas tawaran tempatan...", dealsIn:"Tawaran Tempatan di", local:"Tempatan", available:"Tersedia" },
  ro: { marketplace:"🛒 Piață", loading:"Se încarcă...", near:"Aproape", live:"Live", highway:"Autostradă Info: Surse Locale + Externe", scanningData:"Scanare date piață...", scanningLocal:"Scanare oferte locale...", dealsIn:"Oferte Locale în", local:"Local", available:"Disponibil" },
  cs: { marketplace:"🛒 Tržiště", loading:"Načítání...", near:"Blízko", live:"Živě", highway:"Informační Dálnice: Místní + Externí Zdroje", scanningData:"Skenování dat tržiště...", scanningLocal:"Skenování místních nabídek...", dealsIn:"Místní Nabídky v", local:"Místní", available:"Dostupné" },
  hu: { marketplace:"🛒 Piactér", loading:"Betöltés...", near:"Közel", live:"Élő", highway:"Információs Autópálya: Helyi + Külső Források", scanningData:"Piactér adatok szkennelése...", scanningLocal:"Helyi ajánlatok szkennelése...", dealsIn:"Helyi Ajánlatok", local:"Helyi", available:"Elérhető" },
  fi: { marketplace:"🛒 Markkinapaikka", loading:"Ladataan...", near:"Lähellä", live:"Live", highway:"Tiedon Valtatie: Paikalliset + Ulkoiset Lähteet", scanningData:"Markkinapaikkadatan skannaus...", scanningLocal:"Paikallisten tarjousten skannaus...", dealsIn:"Paikalliset Tarjoukset", local:"Paikallinen", available:"Saatavilla" },
  no: { marketplace:"🛒 Markedsplass", loading:"Laster...", near:"Nær", live:"Live", highway:"Informasjonsmotorvei: Lokale + Eksterne Kilder", scanningData:"Skanner markedsdata...", scanningLocal:"Skanner lokale tilbud...", dealsIn:"Lokale Tilbud i", local:"Lokalt", available:"Tilgjengelig" },
  da: { marketplace:"🛒 Markedsplads", loading:"Indlæser...", near:"Nær", live:"Live", highway:"Informationsmotorvej: Lokale + Eksterne Kilder", scanningData:"Scanner markedsdata...", scanningLocal:"Scanner lokale tilbud...", dealsIn:"Lokale Tilbud i", local:"Lokalt", available:"Tilgængelig" },
  bg: { marketplace:"🛒 Пазар", loading:"Зареждане...", near:"Близо", live:"На Живо", highway:"Информационна Магистрала: Местни + Външни Източници", scanningData:"Сканиране данни пазар...", scanningLocal:"Сканиране местни оферти...", dealsIn:"Местни Оферти в", local:"Местно", available:"Налично" },
  hr: { marketplace:"🛒 Tržnica", loading:"Učitavanje...", near:"Blizu", live:"Uživo", highway:"Informacijska Autocesta: Lokalni + Vanjski Izvori", scanningData:"Skeniranje podataka tržnice...", scanningLocal:"Skeniranje lokalnih ponuda...", dealsIn:"Lokalne Ponude u", local:"Lokalno", available:"Dostupno" },
  sr: { marketplace:"🛒 Пијаца", loading:"Учитавање...", near:"Близу", live:"Уживо", highway:"Информациони Аутопут: Локални + Спољни Извори", scanningData:"Скенирање података пијаце...", scanningLocal:"Скенирање локалних понуда...", dealsIn:"Локалне Понуде у", local:"Локално", available:"Доступно" },
  sk: { marketplace:"🛒 Trhovisko", loading:"Načítanie...", near:"Blízko", live:"Naživo", highway:"Informačná Diaľnica: Miestne + Externé Zdroje", scanningData:"Skenovanie údajov trhoviska...", scanningLocal:"Skenovanie miestnych ponúk...", dealsIn:"Miestne Ponuky v", local:"Miestne", available:"Dostupné" },
  sl: { marketplace:"🛒 Tržnica", loading:"Nalaganje...", near:"Blizu", live:"V Živo", highway:"Informacijska Avtocesta: Lokalni + Zunanji Viri", scanningData:"Skeniranje podatkov tržnice...", scanningLocal:"Skeniranje lokalnih ponudb...", dealsIn:"Lokalne Ponudbe v", local:"Lokalno", available:"Na voljo" },
  et: { marketplace:"🛒 Turg", loading:"Laadimine...", near:"Lähedal", live:"Otse", highway:"Infokiirtee: Kohalikud + Välised Allikad", scanningData:"Turup Andmete skaneerimine...", scanningLocal:"Kohalike pakkumiste skaneerimine...", dealsIn:"Kohalikud Pakkumised", local:"Kohalik", available:"Saadaval" },
  lv: { marketplace:"🛒 Tirgus", loading:"Ielādē...", near:"Tuvu", live:"Tiešraide", highway:"Informācijas Lielceļš: Vietējie + Ārējie Avoti", scanningData:"Tirgus datu skenēšana...", scanningLocal:"Vietējo piedāvājumu skenēšana...", dealsIn:"Vietējie Piedāvājumi", local:"Vietējais", available:"Pieejams" },
  lt: { marketplace:"🛒 Turgus", loading:"Įkeliama...", near:"Šalia", live:"Tiesiogiai", highway:"Informacijos Greitkelis: Vietiniai + Išoriniai Šaltiniai", scanningData:"Turgavietės duomenų nuskaitymas...", scanningLocal:"Vietinių pasiūlymų nuskaitymas...", dealsIn:"Vietiniai Pasiūlymai", local:"Vietinis", available:"Prieinama" },
  be: { marketplace:"🛒 Маркетплейс", loading:"Загрузка...", near:"Побач", live:"Эфір", highway:"Інфамагістраль: Лакальныя + Знешнія Крыніцы", scanningData:"Сканаванне даных маркетплейса...", scanningLocal:"Сканаванне лакальных прапаноў...", dealsIn:"Лакальныя Прапановы ў", local:"Лакальна", available:"Даступна" },
  ka: { marketplace:"🛒 მარკეტპლეისი", loading:"იტვირთება...", near:"ახლოს", live:"ლაივი", highway:"ინფორმაციის მაგისტრალი: ლოკალური + გარე წყაროები", scanningData:"მარკეტპლეისის მონაცემების სკანირება...", scanningLocal:"ლოკალური შეთავაზებების სკანირება...", dealsIn:"ლოკალური შეთავაზებები", local:"ლოკალური", available:"ხელმისაწვდომი" },
  hy: { marketplace:"🛒 Շուկա", loading:"Բեռնում...", near:"Մոտ", live:"Ուղիղ", highway:"Տեղեկատվական Մայրուղի: Տեղական + Արտաքին Աղբյուրներ", scanningData:"Շուկայի տվյալների սկանավորում...", scanningLocal:"Տեղական գործարքների սկանավորում...", dealsIn:"Տեղական Գործարքներ", local:"Տեղական", available:"Հասանելի" },
  az: { marketplace:"🛒 Bazar", loading:"Yüklənir...", near:"Yaxın", live:"Canlı", highway:"Məlumat Magistralı: Yerli + Xarici Mənbələr", scanningData:"Bazar məlumatları skan edilir...", scanningLocal:"Yerli təkliflər skan edilir...", dealsIn:"Yerli Təkliflər", local:"Yerli", available:"Mövcuddur" },
  kk: { marketplace:"🛒 Маркетплейс", loading:"Жүктелуде...", near:"Жақын", live:"Тікелей", highway:"Ақпарат Магистралі: Жергілікті + Сыртқы Көздер", scanningData:"Маркетплейс деректерін сканерлеу...", scanningLocal:"Жергілікті ұсыныстарды сканерлеу...", dealsIn:"Жергілікті Ұсыныстар", local:"Жергілікті", available:"Қолжетімді" },
  ky: { marketplace:"🛒 Базар", loading:"Жүктөлүүдө...", near:"Жакын", live:"Түз", highway:"Маалымат Магистралы: Жергиликтүү + Тышкы Булактар", scanningData:"Базар маалыматтарын сканерлөө...", scanningLocal:"Жергиликтүү сунуштарды сканерлөө...", dealsIn:"Жергиликтүү Сунуштар", local:"Жергиликтүү", available:"Жеткиликтүү" },
  uz: { marketplace:"🛒 Bozor", loading:"Yuklanmoqda...", near:"Yaqin", live:"Jonli", highway:"Axborot Magistrali: Mahalliy + Tashqi Manbalar", scanningData:"Bozor ma'lumotlarini skanerlash...", scanningLocal:"Mahalliy takliflarni skanerlash...", dealsIn:"Mahalliy Takliflar", local:"Mahalliy", available:"Mavjud" },
  tg: { marketplace:"🛒 Бозор", loading:"Боркунӣ...", near:"Наздик", live:"Зинда", highway:"Шоҳроҳи Иттилоот: Манбаъҳои Маҳаллӣ + Берунӣ", scanningData:"Сканкунии маълумоти бозор...", scanningLocal:"Сканкунии пешниҳодҳои маҳаллӣ...", dealsIn:"Пешниҳодҳои Маҳаллӣ дар", local:"Маҳаллӣ", available:"Дастрас" },
  mn: { marketplace:"🛒 Зах зээл", loading:"Ачаалж байна...", near:"Ойр", live:"Шууд", highway:"Мэдээллийн Хурдны Зам: Орон Нутгийн + Гадаад Эх Сурвалж", scanningData:"Зах зээлийн өгөгдөл сканнердаж байна...", scanningLocal:"Орон нутгийн саналыг сканнердаж байна...", dealsIn:"Орон Нутгийн Санал", local:"Орон нутгийн", available:"Боломжтой" },
  km: { marketplace:"🛒 ទីផ្សារ", loading:"កំពុងផ្ទុក...", near:"ជិត", live:"ផ្ទាល់", highway:"ផ្លូវហាយវេព័ត៌មាន: ប្រភពក្នុងស្រុក + ខាងក្រៅ", scanningData:"ស្កេនទិន្នន័យទីផ្សារ...", scanningLocal:"ស្កេនកិច្ចព្រមព្រៀងក្នុងស្រុក...", dealsIn:"កិច្ចព្រមព្រៀងក្នុងស្រុកនៅ", local:"ក្នុងស្រុក", available:"មាន" },
  lo: { marketplace:"🛒 ຕະຫຼາດ", loading:"ກຳລັງໂຫຼດ...", near:"ໃກ້", live:"ສົດ", highway:"ທາງດ່ວນຂໍ້ມູນ: ແຫຼ່ງທ້ອງຖິ່ນ + ພາຍນອກ", scanningData:"ກຳລັງສະແກນຂໍ້ມູນຕະຫຼາດ...", scanningLocal:"ກຳລັງສະແກນດີລທ້ອງຖິ່ນ...", dealsIn:"ດີລທ້ອງຖິ່ນໃນ", local:"ທ້ອງຖິ່ນ", available:"ມີ" },
  my: { marketplace:"🛒 ဈေးကွက်", loading:"တင်နေသည်...", near:"အနီး", live:"တိုက်ရိုက်", highway:"သတင်းအချက်အလက်အမြန်လမ်း: ဒေသခံ + ပြင်ပရင်းမြစ်များ", scanningData:"ဈေးကွက်ဒေတာစကင်န်ဖတ်နေသည်...", scanningLocal:"ဒေသခံအပေးအယူများစကင်န်ဖတ်နေသည်...", dealsIn:"ဒေသခံအပေးအယူများ", local:"ဒေသခံ", available:"ရနိုင်သည်" },
}

const ITEM_T: Record<string, Record<string,string>> = {
  es: { "Weekend Garage Sales in":"Ventas de garaje de fin de semana en", "Estate Sales in":"Ventas de patrimonio en", "Thrift Stores near":"Tiendas de segunda mano cerca de", "Flea Markets in":"Mercados de pulgas en", "Local Deals in":"Ofertas Locales en", "This Weekend":"Este fin de semana", "This Week":"Esta semana", "Daily":"Diario", "Weekends":"Fines de semana", "Available":"Disponible", "Local":"Local" },
  fr: { "Weekend Garage Sales in":"Ventes de garage week-end a", "Estate Sales in":"Ventes de succession a", "Thrift Stores near":"Friperies pres de", "Flea Markets in":"Marches aux puces a", "Local Deals in":"Offres Locales a", "This Weekend":"Ce week-end", "This Week":"Cette semaine", "Daily":"Quotidien", "Weekends":"Week-ends", "Available":"Disponible", "Local":"Local" },
  de: { "Weekend Garage Sales in":"Wochenend-Garagenverkaufe in", "Estate Sales in":"Nachlassverkaufe in", "Thrift Stores near":"Second-Hand-Laden nahe", "Flea Markets in":"Flohmärkte in", "Local Deals in":"Lokale Angebote in", "This Weekend":"Dieses Wochenende", "This Week":"Diese Woche", "Daily":"Taglich", "Weekends":"Wochenenden", "Available":"Verfugbar", "Local":"Lokal" },
}

function tItem(text: string, lang: string): string {
  if (lang === 'en' || !text) return text
  const dict = ITEM_T[lang] || ITEM_T.es
  if (!dict) return text
  let out = text
  const keys = Object.keys(dict).sort((a,b)=>b.length-a.length)
  for (const k of keys) if (out.includes(k)) out = out.replaceAll(k, dict[k])
  return out
}

type Item = { id: string; title: string; source?: string; sale_date?: string; price?: string; description?: string; address?: string; url?: string; image?: string }

export function MarketplacePreview(){
  const { zip, city } = useLocation()
  const { language } = useLanguage()
  const d = D[language] || D.en
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState<string | null>(null)
  const [sourceFilter, setSourceFilter] = useState<string | null>(null)
  const toggle = (k: string) => setOpen(open === k ? null : k)
  const [showForm, setShowForm] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newPrice, setNewPrice] = useState('')
  const [posting, setPosting] = useState(false)
  const [postMsg, setPostMsg] = useState('')

  const postItem = async () => {
    if (!newTitle.trim() || !zip || zip === 'GLOBAL') return
    setPosting(true); setPostMsg('')
    const supabase = createClient() as any
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setPostMsg('Log in to post an item.'); setPosting(false); return }
    const price_cents = Math.round((parseFloat(newPrice) || 0) * 100)
    const { error } = await supabase.from('marketplace_listings').insert({
      title: newTitle.trim(),
      price_cents,
      status: 'active',
      zip_code: zip,
    })
    setPosting(false)
    if (error) { setPostMsg(error.message); return }
    setNewTitle(''); setNewPrice(''); setShowForm(false)
    setPostMsg('Posted ✓')
    load()
  }

  const load = async()=>{
    if (!zip) return
    try {
      setLoading(true)
      const res = await fetch(`/api/marketplace?zip=${encodeURIComponent(zip)}&city=${encodeURIComponent(city || '')}&lang=${language}`)
      if (res.ok) {
        const data = await res.json()
        setItems((data.items || []).slice(0,6)); setLoading(false)
      } else throw new Error("fail")
    } catch {
      setItems([{ id: 'fallback-1', title: `${d.dealsIn} ${city || zip}`, source: d.local, sale_date: d.available }])
      setLoading(false)
    }
  }

  useEffect(()=>{
    if (!zip) return
    load()
    const id = setInterval(load, 10*60*1000)
    return ()=>{ try{ clearInterval(id) }catch{} }
  },[zip, city, language, d.dealsIn, d.local, d.available])

  const shown = sourceFilter ? items.filter(i => tItem(i.source || '', language) === sourceFilter) : items

  if (!zip) return (
    <div className="bg-black/40 backdrop-blur-xl rounded-2xl p-5 border border-white/10 text-white">
      <button onClick={() => toggle('loading')} className="font-bold text-left">{d.marketplace} • {d.loading} {open === 'loading' ? '▴' : '▾'}</button>
      {open === 'loading' && <p className="text-xs text-white/70 mt-2">{d.scanningData}</p>}
    </div>
  )

  return (
    <div className="bg-black/40 backdrop-blur-xl rounded-2xl p-5 border border-white/10 text-white">
      <button onClick={() => toggle('title')} className="font-bold text-left">
        {d.marketplace} • {d.near} {zip} • {d.live} {open === 'title' ? '▴' : '▾'}
      </button>

      <button onClick={() => toggle('highway')} className="block text-left text-xs text-white/50 mt-1 hover:text-white">
        {d.highway}
      </button>
            <button onClick={() => setShowForm(!showForm)} className="mt-3 bg-white text-black text-xs font-black px-3 py-2 rounded-full">
        {showForm ? 'Cancel' : '+ Post an Item'}
      </button>
      {postMsg && <p className="text-xs text-white/70 mt-2">{postMsg}</p>}

      {showForm && (
        <div className="mt-3 space-y-2 bg-white/5 rounded-xl p-3">
          <input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="What are you selling?" className="w-full bg-black/40 text-white text-xs rounded-lg px-3 py-2 border border-white/10 outline-none" />
          <input value={newPrice} onChange={e => setNewPrice(e.target.value)} placeholder="Price, example 50" inputMode="decimal" className="w-full bg-black/40 text-white text-xs rounded-lg px-3 py-2 border border-white/10 outline-none" />
          <p className="text-xs text-white/50">📍 {zip}{city ? ` • ${city}` : ''}</p>
          <button onClick={postItem} disabled={posting || !newTitle.trim()} className="w-full bg-white text-black text-xs font-black px-3 py-2 rounded-full disabled:opacity-50">
            {posting ? 'Posting...' : 'Post to my ZIP'}
          </button>
        </div>
      )}

      {open === 'title' && (
        <div className="text-xs text-white/80 mt-3 space-y-2">
          <div>🛒 {items.length} • {d.near} {zip}{city ? ` • ${city}` : ''} • {d.live}</div>
          <div>Tap an item for more info. Tap its source to filter.</div>
          {sourceFilter && (
            <button onClick={() => setSourceFilter(null)} className="bg-white/10 text-white px-3 py-1 rounded-full font-black">{sourceFilter} ✕</button>
          )}
          <button onClick={load} className="block bg-white/10 text-white px-3 py-1 rounded-full font-black">Refresh now</button>
        </div>
      )}

      {open === 'highway' && (
        <div className="text-xs text-white/80 mt-3 space-y-1">
          <div>{d.highway}</div>
          <div>{d.near} {zip}{city ? ` • ${city}` : ''} • {d.live}</div>
          <div>Updates every 10 minutes.</div>
        </div>
      )}

      {loading? <p className="text-sm mt-3 text-white/60">{d.scanningData}</p> :
      shown.length===0? (
        <button onClick={() => { setSourceFilter(null); load() }} className="block text-left text-sm mt-3 text-white/60 hover:text-white">
          {d.scanningLocal}{sourceFilter ? ` • ${sourceFilter} ✕` : ''}
        </button>
      ) :
      (<div className="mt-3 space-y-3">{shown.map(i=>{
        const source = tItem(i.source || '', language)
        return (
        <div key={i.id} className="bg-white/5 hover:bg-white/10 rounded-xl p-3 transition">
          <button onClick={() => toggle(i.id)} className="w-full text-left">
            <div className="font-semibold truncate pr-2 text-xs">{tItem(i.title, language)} {open === i.id ? '▴' : '▾'}</div>
          </button>
          <div className="flex gap-2 mt-1">
            {source && (
              <button
                onClick={() => setSourceFilter(sourceFilter === source ? null : source)}
                className={sourceFilter === source ? "text-xs text-black bg-white px-2 py-0.5 rounded-full font-black" : "text-xs text-white/50 hover:text-white"}
              >
                {source}
              </button>
            )}
            {i.sale_date && <p className="text-xs text-white/40">• {tItem(i.sale_date, language)}</p>}
          </div>

          {open === i.id && (
            <div className="text-xs text-white/80 mt-3 space-y-1">
              <div className="font-bold text-white">{tItem(i.title, language)}</div>
              {i.price && <div>💲 {i.price}</div>}
              {source && <div>{source}</div>}
              {i.sale_date && <div>📅 {tItem(i.sale_date, language)}</div>}
              <div>📍 {d.near} {zip}{city ? ` • ${city}` : ''}</div>
              {i.address && <div>{i.address}</div>}
              {i.description && <div>{i.description}</div>}
              {i.url && (
                <a href={i.url} target="_blank" rel="noreferrer" className="inline-block bg-white/10 text-white px-3 py-1 rounded-full font-black mt-1">
                  Open ↗
                </a>
              )}
            </div>
          )}
        </div>
      )})}</div>)}
    </div>
  )
}
export default MarketplacePreview
