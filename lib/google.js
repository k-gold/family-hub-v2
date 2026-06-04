import { google } from 'googleapis'
import { supabaseAdmin } from './supabase'

export function getOAuthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${process.env.NEXT_PUBLIC_APP_URL}/api/auth`
  )
}

export async function getAuthorizedClient() {
  const { data, error } = await supabaseAdmin
    .from('google_tokens')
    .select('*')
    .eq('id', 'main')
    .single()

  if (error || !data) throw new Error('No Google tokens found. Re-authorize.')

  const client = getOAuthClient()
  client.setCredentials({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expiry_date: data.expiry_date,
  })

  // Auto-refresh if expired
  client.on('tokens', async (tokens) => {
    await supabaseAdmin
      .from('google_tokens')
      .upsert({
        id: 'main',
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token ?? data.refresh_token,
        expiry_date: tokens.expiry_date,
      })
  })

  return client
}

export function getAuthUrl() {
  const client = getOAuthClient()
  return client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: ['https://www.googleapis.com/auth/calendar.readonly'],
  })
}