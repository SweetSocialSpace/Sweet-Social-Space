import { NextRequest, NextResponse } from 'next/server'
import { EgressClient, EncodedFileOutput, EncodedFileType } from 'livekit-server-sdk'

export async function POST(req: NextRequest) {
  try {
    const { roomName } = await req.json()

    if (!roomName) {
      return NextResponse.json({ egressId: null, error: 'roomName required' }, { status: 400 })
    }

    if (!process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET || !process.env.LIVEKIT_URL) {
      return NextResponse.json({ egressId: null, message: 'LiveKit not configured' })
    }

    const egressClient = new EgressClient(
      process.env.LIVEKIT_URL,
      process.env.LIVEKIT_API_KEY,
      process.env.LIVEKIT_API_SECRET
    )

    const startedAt = new Date().toISOString()
    const filepath = `videos/${roomName}-${Date.now()}.mp4`

    const fileOutput = new EncodedFileOutput({
      fileType: EncodedFileType.MP4,
      filepath,
      output: {
        case: 's3',
        value: {
          accessKey: process.env.S3_ACCESS_KEY || '',
          secret: process.env.S3_SECRET || '',
          bucket: process.env.S3_BUCKET || 'videos',
          region: process.env.S3_REGION || 'us-east-2',
          endpoint: process.env.S3_ENDPOINT || `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/s3`,
          forcePathStyle: true,
        }
      } as any
    })

    const info: any = await egressClient.startRoomCompositeEgress(roomName, { fileOutputs: [fileOutput] } as any)

    return NextResponse.json({
      egressId: info.egressId,
      roomName: info.roomName || roomName,
      status: info.status ?? null,
      startedAt,
      filepath,
      fileType: 'MP4',
      bucket: process.env.S3_BUCKET || 'videos',
    })
  } catch (err: any) {
    console.log('Egress start error', err.message)
    return NextResponse.json({ egressId: null, error: err.message })
  }
}
