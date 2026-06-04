import { NextResponse } from 'next/server'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const lat = searchParams.get('lat') ?? '30.32'
  const lon = searchParams.get('lon') ?? '-97.97'

  try {
    const [current, forecast] = await Promise.all([
      fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${process.env.WEATHER_API_KEY}&units=imperial`
      ).then((r) => r.json()),
      fetch(
        `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${process.env.WEATHER_API_KEY}&units=imperial&cnt=8`
      ).then((r) => r.json()),
    ])

    return NextResponse.json({ current, forecast })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}