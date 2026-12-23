import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const lat = searchParams.get('lat')
  const lon = searchParams.get('lon')
  const zip = searchParams.get('zip') || ''
  const events: any[] = []

  if (!lat || !lon || lat === 'null' || lon === 'null' || lat === 'undefined' || lon === 'undefined') {
    return NextResponse.json({ events: [], zip })
  }

  const clientId = process.env.SEATGEEK_CLIENT_ID || process.env.NEXT_PUBLIC_SEATGEEK_CLIENT_ID || ''

  if (clientId) {
    try {
      const url = `https://api.seatgeek.com/2/events?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&range=15mi&per_page=20&sort=datetime_local.asc&client_id=${encodeURIComponent(clientId)}`
      const res = await fetch(url, { next: { revalidate: 1800 } })
      if (res.ok) {
        const json = await res.json()
        json.events?.forEach((e: any) => {
          const dt = e.datetime_local ? new Date(e.datetime_local) : null
          const performers = (e.performers || []).map((p: any) => p.name).filter(Boolean)
          const genres = (e.performers || []).flatMap((p: any) => (p.genres || []).map((g: any) => g.name)).filter(Boolean)
          const parts: string[] = []
          const extraPerformers = performers.filter((p: string) => !e.title?.toLowerCase().includes(p.toLowerCase()))
          if (extraPerformers.length) parts.push(extraPerformers.join(', '))
          if (genres.length) parts.push(Array.from(new Set(genres)).join(' · '))
          if (e.stats?.lowest_price) parts.push(`Tickets from $${e.stats.lowest_price}`)
          if (e.stats?.listing_count) parts.push(`${e.stats.listing_count} listings`)
          const v = e.venue || {}
          const address = v.extended_address && v.city && v.extended_address.toLowerCase().includes(v.city.toLowerCase())
            ? [v.address, v.extended_address].filter(Boolean).join(', ')
            : [v.address, v.extended_address, v.city, v.state, v.postal_code].filter(Boolean).join(', ')
          events.push({
            id: `sg-${e.id}`,
            title: e.title,
            type: e.type?.replace(/_/g, ' ') || 'Event',
            venue: v.name || '',
            address,
            date: dt && !isNaN(dt.getTime()) ? dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : '',
            time: dt && !isNaN(dt.getTime()) ? dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '',
            url: e.url || '',
            description: parts.join('\n'),
            source: 'SeatGeek',
            icon: e.type === 'concert' ? '🎤' : e.type?.includes('sport') ? '⚾' : e.type === 'theater' ? '🎭' : '🎉',
          })
        })
      }
    } catch {}
  }

  return NextResponse.json({ events: events.slice(0, 20), zip, lat: parseFloat(lat), lon: parseFloat(lon) })
}
