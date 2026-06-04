import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(request) {
  const { pin } = await request.json()

  const { data, error } = await supabaseAdmin
    .from('config')
    .select('value')
    .eq('key', 'pin')
    .single()

  if (error || !data) {
    return NextResponse.json({ error: 'PIN not configured' }, { status: 500 })
  }

  if (data.value !== pin) {
    return NextResponse.json({ success: false }, { status: 401 })
  }

  return NextResponse.json({ success: true })
}