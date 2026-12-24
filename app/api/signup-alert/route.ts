import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-webhook-secret')
  if (!process.env.SIGNUP_WEBHOOK_SECRET || secret !== process.env.SIGNUP_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  let body: any = {}
  try { body = await req.json() } catch {}

  const record = body.record || body
  const meta = record.raw_user_meta_data || record.user_metadata || record || {}
  const email = record.email || meta.email || 'unknown email'
  const name = meta.display_name || meta.username || record.display_name || record.username || 'New neighbor'
  const zip = meta.zip_code || record.zip_code || ''
  const city = meta.city || record.city || ''
  const state = meta.state || record.state || ''
  const country = meta.country || record.country || ''
  const language = meta.preferred_language || record.preferred_language || ''
  const where = [city, state, country].filter(Boolean).join(', ')

  const subject = `New Sweet Social Space signup: ${name}${zip ? ` (${zip})` : ''}`
  const text = [
    'A new neighbor just signed up for Sweet Social Space.',
    '',
    `Name: ${name}`,
    `Email: ${email}`,
    zip ? `ZIP: ${zip}` : '',
    where ? `Area: ${where}` : '',
    language ? `Language: ${language}` : '',
    '',
    `Time: ${new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })} Pacific`,
  ].filter(Boolean).join('\n')

  if (!process.env.RESEND_API_KEY) {
    console.log('SIGNUP ALERT (no RESEND_API_KEY set):', subject, text)
    return NextResponse.json({ ok: true, emailed: false })
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'Sweet Social Space <alerts@sweetsocialspace.com>',
      to: ['harry@sweetsocialspace.com'],
      subject,
      text,
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    console.error('Resend failed:', err)
    return NextResponse.json({ ok: false, error: err }, { status: 500 })
  }

  return NextResponse.json({ ok: true, emailed: true })
}
