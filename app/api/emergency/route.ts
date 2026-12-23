import { NextRequest, NextResponse } from 'next/server'

function distanceMiles(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 3958.8
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
}

export async function GET(req: NextRequest) {
  const zip = req.nextUrl.searchParams.get('zip') || 'GLOBAL'
  if (zip === 'GLOBAL') return NextResponse.json({ alerts: [], noaa: null, quake: null, lastChecked: new Date().toISOString() })

  const { lat, lon } = await fetch(`${req.nextUrl.origin}/api/zips?zip=${zip}`).then(r => r.json()).catch(() => ({}))
  if (!lat || !lon) return NextResponse.json({ alerts: [], noaa: null, quake: null, lastChecked: new Date().toISOString() })

  // Global earthquake API - works for any user's ZIP/location, not just US
  const quakes = await fetch(
    `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&latitude=${lat}&longitude=${lon}&maxradiuskm=50&minmagnitude=2.0&limit=5&orderby=time`
  ).then(r => r.json()).catch(() => null)

  const features = quakes?.features || []

  const alerts = features.map((f: any) => {
    const p = f.properties || {}
    const coords = f.geometry?.coordinates || []
    const qLon = coords[0], qLat = coords[1], depthKm = coords[2]
    return {
      id: f.id,
      type: 'earthquake',
      title: p.title || `M${p.mag} quake nearby`,
      magnitude: p.mag ?? null,
      place: p.place || null,
      time: p.time ? new Date(p.time).toISOString() : null,
      updated: p.updated ? new Date(p.updated).toISOString() : null,
      depthKm: depthKm ?? null,
      distanceMiles: qLat != null && qLon != null ? distanceMiles(lat, lon, qLat, qLon) : null,
      felt: p.felt ?? null,
      tsunami: p.tsunami ? true : false,
      alertLevel: p.alert || null,
      status: p.status || null,
      url: p.url || null,
      detailUrl: p.detail || null,
    }
  })

  const first = alerts[0]

  return NextResponse.json({
    alerts,
    noaa: null,
    quake: first ? `M${first.magnitude} quake nearby` : null,
    lastChecked: new Date().toISOString(),
  })
}
