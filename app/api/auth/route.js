import { NextResponse } from 'next/server'
import { getOAuthClient, getAuthUrl } from '@/lib/google'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')

  if (!code) {
    return NextResponse.redirect(getAuthUrl())
  }

  const client = getOAuthClient()
  const { tokens } = await client.getToken(code)

  await supabaseAdmin.from('google_tokens').upsert({
    id: 'main',
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expiry_date: tokens.expiry_date,
  })

  return NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL}`)
}