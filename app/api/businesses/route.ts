import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const OSM_CATS: Record<string, string> = {
  police: 'police', fire_station: 'fire', library: 'library', community_centre: 'community',
  restaurant: 'restaurant', cafe: 'cafe', fast_food: 'restaurant', pharmacy: 'pharmacy',
  bank: 'bank', fuel: 'gas', marketplace: 'grocery',
}
const CIVIC = ['police', 'fire', 'library', 'community']

async function geocode(zip: string, city: string) {
  try {
    const res = await fetch(`https://api.zippopotam.us/us/${encodeURIComponent(zip)}`)
    if (res.ok) {
      const j = await res.json()
      const p = j.places?.[0]
      if (p) return { la: Number(p.latitude), ln: Number(p.longitude) }
    }
  } catch {}
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(zip + ' ' + city)}`, {
      headers: { 'User-Agent': 'SweetSocialSpace/1.0 (sweetsocialspace.com)' },
    })
    if (res.ok) {
      const j = await res.json()
      if (j[0]) return { la: Number(j[0].lat), ln: Number(j[0].lon) }
    }
  } catch {}
  return null
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const zip = sp.get('zip') || ''
  const city = sp.get('city') || ''
  let la = sp.get('lat') ? Number(sp.get('lat')) : null
  let ln = sp.get('lng') ? Number(sp.get('lng')) : null

  if (la == null || ln == null || isNaN(la) || isNaN(ln)) {
    const g = zip ? await geocode(zip, city) : null
    if (!g) return NextResponse.json({ businesses: [] })
    la = g.la; ln = g.ln
  }

  const q = `[out:json][timeout:25];(
    nwr["amenity"~"^(police|fire_station|library|community_centre)$"]["name"](around:16000,${la},${ln});
    nwr["amenity"~"^(restaurant|cafe|fast_food|pharmacy|bank|fuel|marketplace)$"]["name"](around:8000,${la},${ln});
    nwr["shop"~"^(supermarket|convenience|bakery|hairdresser|beauty)$"]["name"](around:8000,${la},${ln});
    nwr["leisure"="fitness_centre"]["name"](around:8000,${la},${ln});
  );out center tags 120;`

  const servers = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
  for (const server of servers) {
    try {
      const res = await fetch(server, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'SweetSocialSpace/1.0 (sweetsocialspace.com)',
        },
        body: 'data=' + encodeURIComponent(q),
      })
      if (!res.ok) continue
      const json = await res.json()
      const seen = new Set<string>()
      const out: any[] = []
      for (const el of json.elements || []) {
        const t = el.tags || {}
        if (!t.name) continue
        const key = t.name.toLowerCase()
        if (seen.has(key)) continue
        seen.add(key)
        const cat = OSM_CATS[t.amenity] || (t.shop === 'hairdresser' || t.shop === 'beauty' ? 'salon' : t.shop ? 'grocery' : t.leisure === 'fitness_centre' ? 'gym' : t.amenity || t.shop || '')
        const address = [
          [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' '),
          t['addr:city'], t['addr:state'], t['addr:postcode'],
        ].filter(Boolean).join(', ')
        out.push({
          id: `osm-${el.type}-${el.id}`,
          name: t.name,
          category: cat,
          latitude: el.lat ?? el.center?.lat ?? null,
          longitude: el.lon ?? el.center?.lon ?? null,
          address: address || null,
          phone: t.phone || t['contact:phone'] || null,
          website: t.website || t['contact:website'] || null,
          hours: t.opening_hours || null,
          description: t.description || null,
        })
      }
      if (out.length === 0) continue
      out.sort((a, b) => {
        const ca = CIVIC.indexOf(a.category), cb = CIVIC.indexOf(b.category)
        const ra = ca === -1 ? 99 : ca, rb = cb === -1 ? 99 : cb
        if (ra !== rb) return ra - rb
        return a.name.localeCompare(b.name)
      })
      return NextResponse.json(
        { businesses: out.slice(0, 40) },
        { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } }
      )
    } catch {}
  }
  return NextResponse.json({ businesses: [] })
}
