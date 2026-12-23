import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const OSM_CATS: Record<string, string> = {
  police: 'police', fire_station: 'fire', library: 'library', community_centre: 'community',
  restaurant: 'restaurant', cafe: 'cafe', fast_food: 'restaurant', pharmacy: 'pharmacy',
  bank: 'bank', fuel: 'gas', marketplace: 'grocery',
}
const CIVIC = ['police', 'fire', 'library', 'community']

function distMi(aLa: number, aLn: number, bLa: number, bLn: number) {
  const R = 3959 // Earth radius in miles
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

function parse(json: any, la: number, ln: number) {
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
      else continue
    }
    const address = [
      [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' '),
      t['addr:city'], t['addr:state'], t['addr:postcode'],
    ].filter(Boolean).join(', ')
    const eLa = el.lat ?? el.center?.lat ?? null
    const eLn = el.lon ?? el.center?.lon ?? null
    const miles = eLa != null && eLn != null ? distMi(la, ln, eLa, eLn) : null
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
      distance: miles != null ? Math.round(miles * 10) / 10 : null,
      _dist: miles ?? 999,
    })
  }
  return out
}

// The majors by name search, for places the map data forgot to tag.
async function civicByName(zip: string, city: string, la: number, ln: number) {
  const area = zip && zip !== 'GLOBAL' ? zip : city
  if (!area) return []
  const searches: [string, string][] = [
    ['police department', 'police'],
    ['sheriff', 'police'],
    ['fire station', 'fire'],
    ['library', 'library'],
  ]
  const out: any[] = []
  for (const [term, cat] of searches) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&addressdetails=1&extratags=1&q=${encodeURIComponent(term + ' near ' + area)}`
      const res = await fetch(url, {
        headers: { 'User-Agent': 'SweetSocialSpace/1.0 (sweetsocialspace.com)' },
      })
      if (!res.ok) continue
      const j = await res.json()
      for (const r of j || []) {
        const name = r.name || (r.display_name || '').split(',')[0]
        if (!name) continue
        const eLa = Number(r.lat), eLn = Number(r.lon)
        if (isNaN(eLa) || isNaN(eLn)) continue
        const miles = distMi(la, ln, eLa, eLn)
        if (miles > 15) continue
        const a = r.address || {}
        const address = [
          [a.house_number, a.road].filter(Boolean).join(' '),
          a.city || a.town || a.village, a.state, a.postcode,
        ].filter(Boolean).join(', ')
        const ex = r.extratags || {}
        out.push({
          id: `nom-${r.osm_type}-${r.osm_id}`,
          name,
          category: cat,
          latitude: eLa,
          longitude: eLn,
          address: address || null,
          phone: ex.phone || ex['contact:phone'] || null,
          website: ex.website || ex['contact:website'] || null,
          hours: ex.opening_hours || null,
          description: null,
          distance: Math.round(miles * 10) / 10,
          _dist: miles,
        })
      }
    } catch {}
  }
  return out
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const zip = sp.get('zip') || ''
  const city = sp.get('city') || ''
  let la = sp.get('lat') ? Number(sp.get('lat')) : null
  let ln = sp.get('lng') ? Number(sp.get('lng')) : null
  if (la != null && (isNaN(la) || la < -90 || la > 90)) la = null
  if (ln != null && (isNaN(ln) || ln < -180 || ln > 180)) ln = null

  // Trust the ZIP over passed coordinates: if they disagree by more than
  // 60 miles, the coordinates lose.
  if (zip && zip !== 'GLOBAL') {
    const g = await geocode(zip, city)
    if (g) {
      if (la == null || ln == null || distMi(la, ln, g.la, g.ln) > 60) {
        la = g.la; ln = g.ln
      }
    }
  }
  if (la == null || ln == null) return NextResponse.json({ businesses: [] })

  // OpenStreetMap wants its search radius in meters, that's their rule:
  // 16000 = about 10 miles for the majors, 8000 = about 5 miles for the rest.
  const full = `[out:json][timeout:25];(
    nwr["amenity"~"^(police|fire_station|library|community_centre)$"]["name"](around:16000,${la},${ln});
    nwr["office"="government"]["name"~"sheriff|police|fire",i](around:16000,${la},${ln});
    nwr["amenity"~"^(restaurant|cafe|fast_food|pharmacy|bank|fuel|marketplace)$"]["name"](around:8000,${la},${ln});
    nwr["shop"~"^(supermarket|convenience|bakery|hairdresser|beauty)$"]["name"](around:8000,${la},${ln});
    nwr["leisure"="fitness_centre"]["name"](around:8000,${la},${ln});
  );out center tags 140;`

  const simple = `[out:json][timeout:25];(
    nwr["amenity"~"^(police|fire_station|library|community_centre)$"]["name"](around:16000,${la},${ln});
    nwr["amenity"~"^(restaurant|cafe|fast_food|pharmacy|bank|fuel|marketplace)$"]["name"](around:8000,${la},${ln});
    nwr["shop"~"^(supermarket|convenience|bakery|hairdresser|beauty)$"]["name"](around:8000,${la},${ln});
    nwr["leisure"="fitness_centre"]["name"](around:8000,${la},${ln});
  );out center tags 120;`

  let found: any[] = []
  const servers = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
  outer:
  for (const q of [full, simple]) {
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
        const parsed = parse(json, la, ln)
        if (parsed.length === 0) continue
        found = parsed
        break outer
      } catch {}
    }
  }

  // Merge in the majors found by name, skipping anything already listed.
  const civic = await civicByName(zip, city, la, ln)
  const names = new Set(found.map(b => b.name.toLowerCase()))
  for (const c of civic) {
    if (!names.has(c.name.toLowerCase())) {
      names.add(c.name.toLowerCase())
      found.push(c)
    }
  }

  if (found.length === 0) return NextResponse.json({ businesses: [] })

  found.sort((a, b) => {
    const ca = CIVIC.indexOf(a.category), cb = CIVIC.indexOf(b.category)
    const ra = ca === -1 ? 99 : ca, rb = cb === -1 ? 99 : cb
    if (ra !== rb) return ra - rb
    return a._dist - b._dist
  })
  const businesses = found.slice(0, 40).map(({ _dist, ...rest }) => rest)
  return NextResponse.json(
    { businesses },
    { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } }
  )
}
