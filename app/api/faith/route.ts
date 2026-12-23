export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const lang = (searchParams.get('lang') || 'en').toLowerCase().split('-')[0]
  const target = lang === 'zh' ? 'zh-CN' : lang === 'tl' ? 'fil' : lang

  const translate = async (text: string): Promise<string> => {
    if (lang === 'en' || !text) return text
    const tr = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 480))}&langpair=en|${target}`
    ).then(r => r.json()).catch(() => null)
    return tr?.responseData?.translatedText || text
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

    // In-depth inside the platform: 2 verses before, today's, 2 after
    let context: { verse: number; text: string }[] = []
    if (book && chapter && verseNum) {
      const passage = await fetch(
        `https://bible-api.com/${encodeURIComponent(book + ' ' + chapter)}?translation=kjv`
      ).then(r => r.json()).catch(() => null)

      const around = (passage?.verses || []).filter(
        (v: any) => Math.abs(v.verse - verseNum) <= 2
      )
      context = await Promise.all(
        around.map(async (v: any) => ({
          verse: v.verse,
          text: await translate((v.text || '').trim()),
        }))
      )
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
