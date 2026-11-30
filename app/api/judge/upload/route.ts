import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createServiceClient } from '@/lib/supabase/service'

export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const token        = searchParams.get('token')
  const submissionId = searchParams.get('submissionId')

  if (!token || !submissionId) {
    return NextResponse.json({ error: 'Missing parameters' }, { status: 400 })
  }

  // Validate judge session cookie
  const cookieStore = await cookies()
  if (cookieStore.get(`jv_${token}`)?.value !== '1') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const service = createServiceClient()

  const { data: judgeToken } = await service
    .from('judge_tokens')
    .select('id, competitions(status)')
    .eq('token', token)
    .single()

  const competition = judgeToken?.competitions as unknown as { status: string } | null
  if (!judgeToken || competition?.status !== 'judging') {
    return NextResponse.json({ error: 'Invalid or expired token' }, { status: 403 })
  }

  const formData = await req.formData()
  const file = formData.get('file') as File | null
  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  }

  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  if (!allowed.includes(file.type)) {
    return NextResponse.json({ error: 'Only JPEG, PNG, WebP and GIF images are accepted.' }, { status: 400 })
  }
  if (file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: 'File must be under 10 MB.' }, { status: 400 })
  }

  const ext  = file.type.split('/')[1].replace('jpeg', 'jpg')
  const path = `judge-uploads/${judgeToken.id}/${submissionId}.${ext}`

  const buffer = Buffer.from(await file.arrayBuffer())
  const { error: uploadError } = await service.storage
    .from('images')
    .upload(path, buffer, { contentType: file.type, upsert: true })

  if (uploadError) {
    console.error('[judge-upload]', uploadError)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }

  const { data: { publicUrl } } = service.storage.from('images').getPublicUrl(path)

  await service.from('scores').upsert(
    { submission_id: submissionId, judge_token_id: judgeToken.id, judge_upload_url: publicUrl } as never,
    { onConflict: 'submission_id,judge_token_id' },
  )

  return NextResponse.json({ url: publicUrl })
}
