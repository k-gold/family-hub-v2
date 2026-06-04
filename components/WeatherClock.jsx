'use client'
import { useState, useEffect } from 'react'
import { useIdle } from '@/components/ScreensaverWrapper'

const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

export default function WeatherClock() {
  const [time, setTime] = useState(new Date())
  const [weather, setWeather] = useState(null)
  const [forecast, setForecast] = useState([])

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const idle = useIdle()

  useEffect(() => {
    fetchWeather()
    const interval = setInterval(() => {
      if (!idle) fetchWeather()
    }, 10 * 60 * 1000)
    return () => clearInterval(interval)
  }, [idle])

  async function fetchWeather() {
    try {
      const res = await fetch('/api/weather?lat=30.32&lon=-97.97')
      const data = await res.json()
      if (!data.current || !data.forecast) return
      if (data.current.main) setWeather(data.current)
      if (data.forecast.list) {
        const tomorrow = new Date(Date.now() + 86400000).toDateString()
        const dayAfter = new Date(Date.now() + 172800000).toDateString()
        const dailyMap = {}
        data.forecast.list.forEach(item => {
          const d = new Date(item.dt * 1000).toDateString()
          if (d === tomorrow || d === dayAfter) {
            if (!dailyMap[d]) dailyMap[d] = []
            dailyMap[d].push(item)
          }
        })
        const parsed = [tomorrow, dayAfter].map(d => {
          const items = dailyMap[d] || []
          if (!items.length) return null
          const high = Math.round(Math.max(...items.map(i => i.main.temp_max)))
          const low = Math.round(Math.min(...items.map(i => i.main.temp_min)))
          const desc = items[Math.floor(items.length / 2)].weather[0].description
          const dayName = DAYS[new Date(items[0].dt * 1000).getDay()]
          return { day: dayName, high, low, desc }
        }).filter(Boolean)
        setForecast(parsed)
      }
    } catch (err) {
      console.error('Weather error:', err)
    }
  }

  const hours = time.getHours() % 12 || 12
  const minutes = time.getMinutes().toString().padStart(2, '0')
  const ampm = time.getHours() >= 12 ? 'PM' : 'AM'
  const dayName = DAYS[time.getDay()]
  const month = MONTHS[time.getMonth()]
  const date = time.getDate()

  return (
    <div style={{
      background: '#FFFFFF',
      borderRadius: '16px',
      padding: '16px 24px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      boxShadow: '0 1px 4px rgba(61,53,48,0.08)',
      border: '1px solid #E8E0D8',
    }}>
      <div>
        <div style={{ fontSize: '42px', fontWeight: '600', lineHeight: 1, color: '#3D3530' }}>
          {hours}:{minutes}{' '}
          <span style={{ fontSize: '24px', color: '#8C7B75', fontWeight: '400' }}>{ampm}</span>
        </div>
        <div style={{ fontSize: '15px', color: '#8C7B75', marginTop: '4px' }}>
          {dayName}, {month} {date}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0', alignItems: 'stretch' }}>
        {weather && (
          <div style={{ textAlign: 'center', padding: '4px 24px' }}>
            <div style={{ fontSize: '11px', color: '#B0A09A', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
              Today
            </div>
            <div style={{ fontSize: '32px', fontWeight: '600', color: '#C4674F', lineHeight: 1 }}>
              {Math.round(weather.main.temp)}°
            </div>
            <div style={{ fontSize: '12px', color: '#8C7B75', textTransform: 'capitalize', marginTop: '2px' }}>
              {weather.weather[0].description}
            </div>
            <div style={{ fontSize: '11px', color: '#B0A09A', marginTop: '1px' }}>
              {weather.name}
            </div>
          </div>
        )}
        {forecast.map((day, i) => (
          <div key={i} style={{
            textAlign: 'center',
            padding: '4px 24px',
            borderLeft: '1px solid #E8E0D8',
          }}>
            <div style={{ fontSize: '11px', color: '#B0A09A', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
              {day.day}
            </div>
            <div style={{ fontSize: '22px', fontWeight: '500', color: '#8C7B75', lineHeight: 1 }}>
              {day.high}°
            </div>
            <div style={{ fontSize: '11px', color: '#B0A09A', marginTop: '2px' }}>
              {day.low}° low
            </div>
            <div style={{ fontSize: '11px', color: '#B0A09A', textTransform: 'capitalize', marginTop: '1px' }}>
              {day.desc}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}