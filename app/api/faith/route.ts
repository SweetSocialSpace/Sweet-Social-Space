export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const lang = (searchParams.get('lang') || 'en').toLowerCase().split('-')[0]
  const target = lang === 'zh' ? 'zh-CN' : lang === 'tl' ? 'fil' : lang

  const translate = async (text: string): Promise<string> => {
    if (lang === 'en' || !text) return text
    const tr = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 480))}&langpair=en|${target}`,
      { next: { revalidate: 86400 } } as any
    ).then(r => r.json()).catch(() => null)
    return tr?.responseData?.translatedText || text
  }

  // Translate a whole chapter: group verses into <480-char chunks
  const translateVerses = async (verses: { verse: number; text: string }[]) => {
    if (lang === 'en') return verses
    const out: { verse: number; text: string }[] = []
    let chunk: { verse: number; text: string }[] = []
    let size = 0
    const flush = async () => {
      if (!chunk.length) return
      const joined = chunk.map(v => v.text).join('\n|||\n')
      const translated = await translate(joined)
      const parts = translated.split('|||').map(s => s.trim())
      chunk.forEach((v, i) => out.push({ verse: v.verse, text: parts[i] || v.text }))
      chunk = []; size = 0
    }
    for (const v of verses) {
      if (size + v.text.length > 440 && chunk.length) await flush()
      chunk.push(v); size += v.text.length + 6
    }
    await flush()
    return out
  }

  const PROMPTS: Record<string, string> = {
    'Mark 12:31': 'Who on your block can you show love to today?',
    'James 2:17': 'Is there a neighbor nearby who needs a hand?',
    'Psalm 46:10': 'Take 30 seconds before you scroll. Breathe.',
    'Matthew 25:40': "That free couch? Someone's blessing.",
    'Matthew 5:16': 'Post one encouragement to your block today.',
    'Galatians 6:2': 'Someone near you is carrying something heavy.',
    'Psalm 34:18': 'Check on a neighbor today.',
    'Luke 6:31': 'WWJD on your block today?',
  }

  try {
    const verse = await fetch('https://beta.ourmanna.com/api/v1/get/?format=json&order=random', {
      next: { revalidate: 3600 },
    }).then(r => r.json()).catch(() => null)

    const rawText: string =
      verse?.text || verse?.verse?.text || verse?.details?.text ||
      'The Lord is near to the brokenhearted.'
    const ref: string =
      verse?.reference || verse?.verse?.reference || 'Psalm 34:18'

    const m = ref.match(/^(.+?)\s+(\d+):(\d+)(?:-(\d+))?/)
    const book = m?.[1] || null
    const chapter = m ? Number(m[2]) : null
    const verseNum = m ? Number(m[3]) : null

    // Whole chapter, in the user's language, inside the platform
    let context: { verse: number; text: string }[] = []
    if (book && chapter) {
      const passage = await fetch(
        `https://bible-api.com/${encodeURIComponent(book + ' ' + chapter)}?translation=kjv`,
        { next: { revalidate: 86400 } } as any
      ).then(r => r.json()).catch(() => null)

      const all = (passage?.verses || []).map((v: any) => ({
        verse: v.verse,
        text: (v.text || '').trim(),
      }))
      context = await translateVerses(all)
    }

    const [text, prompt] = await Promise.all([
      translate(rawText),
      translate(PROMPTS[ref] || 'Encourage a neighbor today.'),
    ])

    return Response.json({
      text,
      original_text: rawText,
      reference: ref,
      book,
      chapter,
      verse: verseNum,
      context,
      prompt,
      lang,
      translated: lang !== 'en' && text !== rawText,
      version: verse?.version || verse?.verse?.version || null,
      source: 'OurManna',
      date: new Date().toISOString().slice(0, 10),
      wholeBible: true,
    })
  } catch {
    const rawText = 'The Lord is near to the brokenhearted.'
    const [text, prompt] = await Promise.all([
      translate(rawText),
      translate('Check on a neighbor today.'),
    ])
    return Response.json({
      text,
      original_text: rawText,
      reference: 'Psalm 34:18',
      book: 'Psalm',
      chapter: 34,
      verse: 18,
      context: [],
      prompt,
      lang,
      translated: lang !== 'en' && text !== rawText,
      source: 'Fallback',
      date: new Date().toISOString().slice(0, 10),
      fallback: true,
      wholeBible: false,
    })
  }
}
