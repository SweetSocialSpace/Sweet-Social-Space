import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const zip = searchParams.get('zip') || ''
  const city = searchParams.get('city') || ''
  const lat = searchParams.get('lat')
  const lon = searchParams.get('lon')
  const events: any[] = []

  if (!lat || !lon || lat === 'null' || lon === 'null' || lat === 'undefined' || lon === 'undefined') {
    return NextResponse.json({ events: [], zip, city })
  }

  const apiKey = process.env.TICKETMASTER_API_KEY || process.env.NEXT_PUBLIC_TICKETMASTER_API_KEY || ''

  if (apiKey) {
    try {
      const start = new Date().toISOString().split('.')[0] + 'Z'
      const url = `https://app.ticketmaster.com/discovery/v2/events.json?latlong=${encodeURIComponent(lat)},${encodeURIComponent(lon)}&radius=15&unit=miles&size=20&sort=date,asc&startDateTime=${encodeURIComponent(start)}&apikey=${encodeURIComponent(apiKey)}`
      const res = await fetch(url, { next: { revalidate: 1800 } })
      if (res.ok) {
        const json = await res.json()
        const list = json?._embedded?.events || []
        list.forEach((e: any) => {
          const venue = e._embedded?.venues?.[0] || {}
          const dt = e.dates?.start?.dateTime ? new Date(e.dates.start.dateTime) : null
          const cls = e.classifications?.[0] || {}
          const price = e.priceRanges?.[0]
          const parts: string[] = []
          if (e.info) parts.push(e.info)
          if (e.pleaseNote) parts.push(e.pleaseNote)
          const genre = [cls.segment?.name, cls.genre?.name, cls.subGenre?.name].filter((g: any) => g && g !== 'Undefined').join(' · ')
          if (genre) parts.push(genre)
          if (price) parts.push(`Tickets $${price.min}–$${price.max} ${price.currency || ''}`.trim())
          if (e.dates?.status?.code && e.dates.status.code !== 'onsale') parts.push(`Status: ${e.dates.status.code}`)
          events.push({
            id: `tm-${e.id}`,
            title: e.name,
            venue: venue.name || '',
            address: [venue.address?.line1, venue.city?.name, venue.state?.stateCode, venue.postalCode].filter(Boolean).join(', '),
            date: dt && !isNaN(dt.getTime()) ? dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : (e.dates?.start?.localDate || ''),
            time: dt && !isNaN(dt.getTime()) ? dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '',
            url: e.url || '',
            description: parts.join('\n\n'),
            source: 'Ticketmaster',
            icon: cls.segment?.name === 'Music' ? '🎤' : cls.segment?.name === 'Sports' ? '⚾' : cls.segment?.name === 'Arts & Theatre' ? '🎭' : '🎉',
          })
        })
      }
    } catch {}
  }

  return NextResponse.json({ events: events.slice(0, 20), zip, city })
}
