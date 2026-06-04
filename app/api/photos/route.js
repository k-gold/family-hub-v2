import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('photos')
    .select('id, url')
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(request) {
  const { url } = await request.json()
  if (!url) return NextResponse.json({ error: 'No url provided' }, { status: 400 })

  const { error } = await supabaseAdmin
    .from('photos')
    .insert({ url })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ url })
}

export async function DELETE(request) {
  const { id, url } = await request.json()

  const filename = url.split('/').pop()
  await supabaseAdmin.storage.from('photos').remove([filename])

  const { error } = await supabaseAdmin
    .from('photos')
    .delete()
    .eq('id', id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}