import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { bboxForRadius, SCOPE_RADIUS_MILES, milesBetween } from '@/lib/location-scope'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const zip = searchParams.get('zip')?.trim()
  const lat = searchParams.get('lat')
  const lng = searchParams.get('lng')
  const scope = (searchParams.get('scope') as '5mi' | '10mi' | '15mi' | '20mi') || '10mi'

  if (!zip) return NextResponse.json({ drop: null, drops: [] })

  const supabase = createClient()
  const now = new Date()
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  let rows: any[] = []
  const radiusMiles = SCOPE_RADIUS_MILES[scope] || 10

  if (lat && lng) {
    const bbox = bboxForRadius(parseFloat(lat), parseFloat(lng), radiusMiles)
    const { data } = await supabase
      .from('drops')
      .select('*')
      .gte('latitude', bbox.minLat).lte('latitude', bbox.maxLat)
      .gte('longitude', bbox.minLng).lte('longitude', bbox.maxLng)
      .order('is_sponsored', { ascending: false })
      .order('starts_at', { ascending: false })
      .limit(10)
    rows = data || []
  } else {
    const { data } = await supabase
      .from('drops')
      .select('*')
      .eq('zip_code', zip)
      .order('is_sponsored', { ascending: false })
      .order('starts_at', { ascending: false })
      .limit(10)
    rows = data || []
  }

  const drops = rows
    .map((d: any) => {
      const distanceMiles =
        lat && lng && d.latitude && d.longitude
          ? Math.round(milesBetween(parseFloat(lat), parseFloat(lng), d.latitude, d.longitude) * 10) / 10
          : null
      const startsAt = d.starts_at ? new Date(d.starts_at) : null
      const endsAt = d.ends_at ? new Date(d.ends_at) : null
      return {
        ...d,
        distanceMiles,
        isLive: !!startsAt && startsAt <= now && (!endsAt || endsAt >= now),
        isUpcoming: !!startsAt && startsAt > now,
        isExpired: !!endsAt && endsAt < now,
      }
    })
    .filter((d: any) => d.distanceMiles == null || d.distanceMiles <= radiusMiles)
    .sort((a: any, b: any) =>
      Number(b.isLive) - Number(a.isLive) ||
      Number(b.is_sponsored) - Number(a.is_sponsored) ||
      (a.distanceMiles ?? 999) - (b.distanceMiles ?? 999)
    )

  // Prefer a live/upcoming drop for the main box; only fall back to old if that's all there is
  const drop = drops.find((d: any) => !d.isExpired) || drops[0] || null

  return NextResponse.json({ drop, drops, zip, scope, radiusMiles, count: drops.length })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { zip_code, title, description, business_name, claim_url, price_paid } = body
  if (!zip_code || !title) return NextResponse.json({ error: 'Missing' }, { status: 400 })

  const supabase = createClient()
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  tomorrow.setHours(10, 0, 0, 0)

  const { data, error } = await supabase.from('drops').insert({
    zip_code: zip_code.trim(),
    title,
    description,
    business_name,
    claim_url,
    price_paid: price_paid || 0,
    is_sponsored: true,
    type: 'deal',
    starts_at: tomorrow.toISOString(),
    ends_at: new Date(tomorrow.getTime() + 24 * 60 * 60 * 1000).toISOString()
  }).select().single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ drop: data })
}
