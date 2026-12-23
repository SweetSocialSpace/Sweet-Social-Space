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

// Real departments first, then other civic, then everything else.
function rank(b: any) {
  if (/sheriff|police department|police administration|fire department|fire station/i.test(b.name)) return 0
  if (b.category === 'library') return 1
  if (CIVIC.includes(b.category)) return 2
  return 3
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
  const out: any[] = []
  for (const el of json.elements || []) {
    const t = el.tags || {}
    if (!t.name) continue
    // Private security companies and bare suite numbers are not police.
    if (/security/i.test(t.name)) continue
    if (/^\d+\s+suite$/i.test(t.name.trim())) continue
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

async function overpass(q: string) {
  const servers = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
  // Two rounds: these free servers fail sometimes, a retry usually lands.
  for (let round = 0; round < 2; round++) {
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
        if (json && Array.isArray(json.elements)) return json
      } catch {}
    }
  }
  return null
}

// The majors by name search, for places the map data forgot to tag.
async function civicByName(zip: string, city: string, la: number, ln: number, radiusMi: number) {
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
        if (/security/i.test(name)) continue
        const eLa = Number(r.lat), eLn = Number(r.lon)
        if (isNaN(eLa) || isNaN(eLn)) continue
        const miles = distMi(la, ln, eLa, eLn)
        if (miles > radiusMi) continue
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

  // The user's radius selector: 5, 10, 15, or 20 miles.
  let radiusMi = Number(sp.get('radius')) || 10
  if (radiusMi < 1) radiusMi = 1
  if (radiusMi > 25) radiusMi = 25
  const radiusM = Math.round(radiusMi * 1609) // OpenStreetMap wants meters

  // The ZIP always wins: search around the ZIP center, period.
  if (zip && zip !== 'GLOBAL') {
    const g = await geocode(zip, city)
    if (g) {
      la = g.la; ln = g.ln
    }
  }
  if (la == null || ln == null) return NextResponse.json({ businesses: [], center: null })

  // Majors get their own search so the cap on the rest can't cut them off.
  // Both searches use the radius the user picked.
  const civicQ = `[out:json][timeout:25];nwr["amenity"~"^(police|fire_station|library|community_centre)$"]["name"](around:${radiusM},${la},${ln});out center tags;`

  const restQ = `[out:json][timeout:25];(
    nwr["amenity"~"^(restaurant|cafe|fast_food|pharmacy|bank|fuel|marketplace)$"]["name"](around:${radiusM},${la},${ln});
    nwr["shop"~"^(supermarket|convenience|bakery|hairdresser|beauty)$"]["name"](around:${radiusM},${la},${ln});
    nwr["leisure"="fitness_centre"]["name"](around:${radiusM},${la},${ln});
  );out center tags 800;`

  const found: any[] = []
  const seen = new Set<string>()
  const addAll = (list: any[]) => {
    for (const b of list) {
      // Same name at a different location is a different branch, keep it.
      const key = b.name.toLowerCase() + '|' + (b.address || `${b.latitude},${b.longitude}`)
      if (seen.has(key)) continue
      seen.add(key)
      found.push(b)
    }
  }

  const civicJson = await overpass(civicQ)
  if (civicJson) addAll(parse(civicJson, la, ln))

  const restJson = await overpass(restQ)
  if (restJson) addAll(parse(restJson, la, ln))

  addAll(await civicByName(zip, city, la, ln, radiusMi))

  found.sort((a, b) => {
    const ra = rank(a), rb = rank(b)
    if (ra !== rb) return ra - rb
    return a._dist - b._dist
  })

  // Guaranteed slots per category, so no category crowds out another
  // in any ZIP. Majors first, then the regular businesses.
  const slots: Record<string, number> = {
    police: 6, fire: 6, library: 4, community: 3,
    restaurant: 8, grocery: 8, bank: 6, pharmacy: 4,
    cafe: 4, gas: 3, salon: 3, gym: 3,
  }
  const majors: any[] = []
  for (const cat of CIVIC) {
    majors.push(...found.filter(b => b.category === cat).slice(0, slots[cat]))
  }
  majors.sort((a, b) => {
    const ra = rank(a), rb = rank(b)
    if (ra !== rb) return ra - rb
    return a._dist - b._dist
  })
  const others: any[] = []
  for (const cat of ['restaurant', 'grocery', 'bank', 'pharmacy', 'cafe', 'gas', 'salon', 'gym']) {
    others.push(...found.filter(b => b.category === cat).slice(0, slots[cat]))
  }
  others.sort((a, b) => a._dist - b._dist)
  const businesses = [...majors, ...others].map(({ _dist, ...rest }) => rest)

  // Never cache an answer with no majors: that means a search failed,
  // and the next load should get to try again.
  const cache = majors.length > 0
    ? 'public, s-maxage=3600, stale-while-revalidate=86400'
    : 'no-store'

  return NextResponse.json(
    { businesses, center: { lat: la, lng: ln, zip, radiusMi } },
    { headers: { 'Cache-Control': cache } }
  )
}
