import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const OSM_CATS: Record<string, string> = {
  police: 'police', fire_station: 'fire', library: 'library', community_centre: 'community',
  restaurant: 'restaurant', cafe: 'cafe', fast_food: 'restaurant', pharmacy: 'pharmacy',
  bank: 'bank', fuel: 'gas', marketplace: 'grocery',
}
const CIVIC = ['police', 'fire', 'library', 'community']

function distKm(aLa: number, aLn: number, bLa: number, bLn: number) {
  const R = 6371
  const dLa = (bLa - aLa) * Math.PI / 180
  const dLn = (bLn - aLn) * Math.PI / 180
  const s = Math.sin(dLa / 2) ** 2 + Math.cos(aLa * Math.PI / 180) * Math.cos(bLa * Math.PI / 180) * Math.sin(dLn / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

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
  if (la != null && (isNaN(la) || la < -90 || la > 90)) la = null
  if (ln != null && (isNaN(ln) || ln < -180 || ln > 180)) ln = null

  // Trust the ZIP over passed coordinates: if they disagree, coordinates lose.
  if (zip && zip !== 'GLOBAL') {
    const g = await geocode(zip, city)
    if (g) {
      if (la == null || ln == null || distKm(la, ln, g.la, g.ln) > 100) {
        la = g.la; ln = g.ln
      }
    }
  }
  if (la == null || ln == null) return NextResponse.json({ businesses: [] })

  const q = `[out:json][timeout:25];(
    nwr["amenity"~"^(police|fire_station|library|community_centre)$"]["name"](around:16000,${la},${ln});
    nwr["name"~"sheriff|police department|fire department|fire station",i](around:16000,${la},${ln});
    nwr["amenity"~"^(restaurant|cafe|fast_food|pharmacy|bank|fuel|marketplace)$"]["name"](around:8000,${la},${ln});
    nwr["shop"~"^(supermarket|convenience|bakery|hairdresser|beauty)$"]["name"](around:8000,${la},${ln});
    nwr["leisure"="fitness_centre"]["name"](around:8000,${la},${ln});
  );out center tags 140;`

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
        let cat = OSM_CATS[t.amenity] || (t.shop === 'hairdresser' || t.shop === 'beauty' ? 'salon' : t.shop ? 'grocery' : t.leisure === 'fitness_centre' ? 'gym' : t.amenity || t.shop || '')
        if (!cat || cat === 'government') {
          if (/sheriff|police/i.test(t.name)) cat = 'police'
          else if (/fire/i.test(t.name)) cat = 'fire'
          else if (/library/i.test(t.name)) cat = 'library'
        }
        const address = [
          [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' '),
          t['addr:city'], t['addr:state'], t['addr:postcode'],
        ].filter(Boolean).join(', ')
        const eLa = el.lat ?? el.center?.lat ?? null
        const eLn = el.lon ?? el.center?.lon ?? null
        out.push({
          id: `osm-${el.type}-${el.id}`,
          name: t.name,
          category: cat,
          latitude: eLa,
          longitude: eLn,
          address: address || null,
          phone: t.phone || t['contact:phone'] || null,
          website: t.website || t['contact:website'] || null,
          hours: t.opening_hours || null,
          description: t.description || null,
          _dist: eLa != null && eLn != null ? distKm(la, ln, eLa, eLn) : 999,
        })
      }
      if (out.length === 0) continue
      out.sort((a, b) => {
        const ca = CIVIC.indexOf(a.category), cb = CIVIC.indexOf(b.category)
        const ra = ca === -1 ? 99 : ca, rb = cb === -1 ? 99 : cb
        if (ra !== rb) return ra - rb
        return a._dist - b._dist
      })
      const businesses = out.slice(0, 40).map(({ _dist, ...rest }) => rest)
      return NextResponse.json(
        { businesses },
        { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } }
      )
    } catch {}
  }
  return NextResponse.json({ businesses: [] })
}
