import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('meals')
    .select('*')
    .order('meal_date', { ascending: true })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(request) {
  const { meal_date, title } = await request.json()
  const { data, error } = await supabaseAdmin
    .from('meals')
    .upsert({ meal_date, title })
    .select()
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function DELETE(request) {
  const { meal_date } = await request.json()
  const { error } = await supabaseAdmin
    .from('meals')
    .delete()
    .eq('meal_date', meal_date)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}