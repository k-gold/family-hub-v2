import { NextResponse } from 'next/server'
import { google } from 'googleapis'
import { getAuthorizedClient } from '@/lib/google'
import { CALENDARS } from '@/config/calendars'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const timeMin = searchParams.get('timeMin')
  const timeMax = searchParams.get('timeMax')

  try {
    const auth = await getAuthorizedClient()
    const calendarApi = google.calendar({ version: 'v3', auth })

    const results = await Promise.all(
  CALENDARS.filter((cal) => !cal.placeholder).map((cal) =>
    calendarApi.events.list({
          calendarId: cal.id,
          timeMin,
          timeMax,
          singleEvents: true,
          orderBy: 'startTime',
          maxResults: 100,
        }).then((res) => ({
          calendarId: cal.id,
          color: cal.color,
          label: cal.label,
          events: res.data.items,
        })).catch(() => ({
          calendarId: cal.id,
          color: cal.color,
          label: cal.label,
          events: [],
        }))
      )
    )

    return NextResponse.json(results)
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}