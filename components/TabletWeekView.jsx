'use client'
import { useState, useEffect, useRef } from 'react'
import { CALENDARS } from '@/config/calendars'
import { useIdle } from '@/components/ScreensaverWrapper'

const HOUR_START = 5
const HOUR_END = 23
const HOUR_HEIGHT = 60
const TIME_GUTTER = 48

function formatHour(h) {
  if (h === 0) return '12am'
  if (h < 12) return `${h}am`
  if (h === 12) return '12pm'
  return `${h - 12}pm`
}

function dateKey(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function parseLocalDate(str) {
  if (!str) return null
  if (str.includes('T')) return new Date(str)
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function startOfWeek(date) {
  const d = new Date(date)
  d.setDate(d.getDate() - d.getDay())
  d.setHours(0, 0, 0, 0)
  return d
}

function addDays(date, n) {
  const d = new Date(date)
  d.setDate(d.getDate() + n)
  return d
}

function startOfDay(d) {
  const n = new Date(d)
  n.setHours(0, 0, 0, 0)
  return n
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
const TRACK_HEIGHT = 22
const TRACK_GAP = 2

export default function TabletWeekView() {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()))
  const [timedEventsByDay, setTimedEventsByDay] = useState({})
  const [allDayEvents, setAllDayEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [enabledCalendars, setEnabledCalendars] = useState(
    Object.fromEntries(CALENDARS.map(c => [c.label, true]))
  )
  const scrollRef = useRef(null)
  const today = new Date()
  const idle = useIdle()

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  useEffect(() => {
    if (!idle) fetchEvents()
  }, [weekStart, idle])

  useEffect(() => {
    setTimeout(() => {
      if (scrollRef.current) {
        const currentHour = new Date().getHours()
        const scrollTop = Math.max(0, (currentHour - HOUR_START - 1) * HOUR_HEIGHT)
        scrollRef.current.scrollTop = scrollTop
      }
    }, 100)
  }, [])

  async function fetchEvents() {
    setLoading(true)
    try {
      const start = new Date(weekStart)
      start.setHours(0, 0, 0, 0)
      const end = addDays(weekStart, 7)
      end.setHours(23, 59, 59, 999)

      const res = await fetch(`/api/calendar?timeMin=${start.toISOString()}&timeMax=${end.toISOString()}`)
      const data = await res.json()
      if (!Array.isArray(data)) return

      const newTimedByDay = {}
      const newAllDay = []

      data.forEach(cal => {
        (cal.events || []).forEach(event => {
          const isAllDay = !event.start?.dateTime
          const startDate = parseLocalDate(event.start?.dateTime || event.start?.date)
          const endDate = parseLocalDate(event.end?.dateTime || event.end?.date)
          if (!startDate) return

          if (isAllDay) {
            const rawEnd = endDate ? new Date(endDate.getTime() - 86400000) : new Date(startDate)
            newAllDay.push({
              ...event,
              calendarColor: cal.color,
              calendarLabel: cal.label,
              spanStart: startOfDay(startDate),
              spanEnd: startOfDay(rawEnd),
            })
          } else {
            const k = dateKey(startDate)
            if (!newTimedByDay[k]) newTimedByDay[k] = []
            newTimedByDay[k].push({ ...event, color: cal.color, calendarLabel: cal.label })
          }
        })
      })

      setTimedEventsByDay(newTimedByDay)
      setAllDayEvents(newAllDay)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  function toggleCalendar(label) {
    setEnabledCalendars(prev => ({ ...prev, [label]: !prev[label] }))
  }

  function getEventStyle(event) {
    const start = parseLocalDate(event.start.dateTime)
    const end = parseLocalDate(event.end.dateTime)
    if (!start || !end) return null
    const startHour = start.getHours() + start.getMinutes() / 60
    const endHour = end.getHours() + end.getMinutes() / 60
    const clampedStart = Math.max(startHour, HOUR_START)
    const clampedEnd = Math.min(endHour, HOUR_END)
    if (clampedEnd <= clampedStart) return null
    const top = (clampedStart - HOUR_START) * HOUR_HEIGHT
    const height = Math.max((clampedEnd - clampedStart) * HOUR_HEIGHT, 22)
    return { top, height }
  }

  // Build spanning tracks for all-day events
  function buildAllDayTracks() {
    const ws = startOfDay(weekStart)
    const we = startOfDay(addDays(weekStart, 6))

    const visible = allDayEvents.filter(e =>
      enabledCalendars[e.calendarLabel] &&
      e.spanStart <= we && e.spanEnd >= ws
    )

    visible.sort((a, b) => {
      const aDays = (a.spanEnd - a.spanStart) / 86400000
      const bDays = (b.spanEnd - b.spanStart) / 86400000
      if (bDays !== aDays) return bDays - aDays
      return a.spanStart - b.spanStart
    })

    const tracks = []
    const eventTracks = visible.map(event => {
      const clampedStart = event.spanStart < ws ? ws : event.spanStart
      const clampedEnd = event.spanEnd > we ? we : event.spanEnd
      const startCol = Math.round((clampedStart - ws) / 86400000)
      const endCol = Math.round((clampedEnd - ws) / 86400000)

      let track = 0
      while (true) {
        if (!tracks[track]) { tracks[track] = []; break }
        const conflicts = tracks[track].some(e => {
          const eStart = Math.round((Math.max(e.spanStart, ws) - ws) / 86400000)
          const eEnd = Math.round((Math.min(e.spanEnd, we) - ws) / 86400000)
          return !(endCol < eStart || startCol > eEnd)
        })
        if (!conflicts) break
        track++
      }
      tracks[track].push(event)
      return { event, track, startCol, endCol }
    })

    return { eventTracks, trackCount: tracks.length }
  }

  const { eventTracks: allDayTracks, trackCount } = buildAllDayTracks()
  const allDayBannerHeight = trackCount > 0 ? trackCount * (TRACK_HEIGHT + TRACK_GAP) + 8 : 0

  const totalHeight = (HOUR_END - HOUR_START) * HOUR_HEIGHT
  const now = new Date()
  const nowTop = now.getHours() >= HOUR_START && now.getHours() < HOUR_END
    ? (now.getHours() - HOUR_START + now.getMinutes() / 60) * HOUR_HEIGHT
    : null

  const weekEndDate = addDays(weekStart, 6)
  const headingText = weekStart.getMonth() === weekEndDate.getMonth()
    ? `${MONTHS[weekStart.getMonth()]} ${weekStart.getFullYear()}`
    : `${MONTHS[weekStart.getMonth()]} – ${MONTHS[weekEndDate.getMonth()]} ${weekStart.getFullYear()}`

  return (
    <div style={{
      background: '#FFFFFF',
      borderRadius: '16px',
      padding: '16px',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      boxShadow: '0 1px 4px rgba(61,53,48,0.08)',
      border: '1px solid #E8E0D8',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {CALENDARS.map(cal => (
            <button
              key={cal.label}
              onClick={() => toggleCalendar(cal.label)}
              style={{
                display: 'flex', alignItems: 'center', gap: '5px',
                background: enabledCalendars[cal.label] ? cal.color + '15' : '#F5F0E8',
                border: `1px solid ${enabledCalendars[cal.label] ? cal.color : '#E8E0D8'}`,
                borderRadius: '20px',
                padding: '4px 12px',
                cursor: 'pointer',
                fontSize: '12px',
                color: enabledCalendars[cal.label] ? '#3D3530' : '#B0A09A',
                transition: 'all 0.15s',
              }}>
              <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: enabledCalendars[cal.label] ? cal.color : '#D4C4BC' }} />
              {cal.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={() => setWeekStart(startOfWeek(new Date()))}
            style={{
              background: 'none', border: '1px solid #E8E0D8', color: '#8C7B75',
              borderRadius: '8px', padding: '4px 10px', cursor: 'pointer', fontSize: '12px',
            }}>Today</button>
          <button onClick={() => setWeekStart(w => addDays(w, -7))} style={{
            background: 'none', border: '1px solid #E8E0D8', color: '#8C7B75',
            borderRadius: '8px', padding: '4px 14px', cursor: 'pointer', fontSize: '18px', lineHeight: 1,
          }}>‹</button>
          <span style={{ fontSize: '15px', color: '#3D3530', fontWeight: '600', minWidth: '180px', textAlign: 'center' }}>
            {headingText}
          </span>
          <button onClick={() => setWeekStart(w => addDays(w, 7))} style={{
            background: 'none', border: '1px solid #E8E0D8', color: '#8C7B75',
            borderRadius: '8px', padding: '4px 14px', cursor: 'pointer', fontSize: '18px', lineHeight: 1,
          }}>›</button>
        </div>
      </div>

      {/* Day header row */}
      <div style={{ display: 'flex', borderBottom: '1px solid #E8E0D8' }}>
        <div style={{ width: `${TIME_GUTTER}px`, flexShrink: 0 }} />
        {weekDays.map((day) => {
          const k = dateKey(day)
          const isToday = k === dateKey(today)
          return (
            <div key={k} style={{ flex: 1, borderLeft: '1px solid #F0EAE4', padding: '4px', textAlign: 'center' }}>
              <div style={{
                fontSize: '10px', color: isToday ? '#C4674F' : '#B0A09A',
                fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.06em',
              }}>{DAY_LABELS[day.getDay()]}</div>
              <div style={{
                fontSize: '20px', fontWeight: isToday ? '700' : '400',
                color: isToday ? '#C4674F' : '#3D3530', lineHeight: 1.1,
              }}>{day.getDate()}</div>
            </div>
          )
        })}
      </div>

      {/* All-day spanning banner */}
      {allDayBannerHeight > 0 && (
        <div style={{
          display: 'flex',
          borderBottom: '1px solid #E8E0D8',
          position: 'relative',
          height: `${allDayBannerHeight}px`,
          flexShrink: 0,
        }}>
          <div style={{ width: `${TIME_GUTTER}px`, flexShrink: 0, borderRight: '1px solid #F0EAE4' }}>
            <span style={{ fontSize: '9px', color: '#B0A09A', paddingLeft: '4px', paddingTop: '4px', display: 'block' }}>all‑day</span>
          </div>
          <div style={{ flex: 1, position: 'relative' }}>
            {allDayTracks.map(({ event, track, startCol, endCol }, i) => {
              const colWidth = 100 / 7
              const left = startCol * colWidth
              const width = (endCol - startCol + 1) * colWidth
              const top = track * (TRACK_HEIGHT + TRACK_GAP) + 4
              return (
                <div key={i} style={{
                  position: 'absolute',
                  left: `calc(${left}% + 2px)`,
                  width: `calc(${width}% - 4px)`,
                  top: `${top}px`,
                  height: `${TRACK_HEIGHT}px`,
                  background: event.calendarColor + '25',
                  borderLeft: `3px solid ${event.calendarColor}`,
                  borderRadius: '4px',
                  padding: '0 5px',
                  display: 'flex',
                  alignItems: 'center',
                  overflow: 'hidden',
                }}>
                  <span style={{
                    fontSize: '11px', color: '#3D3530', fontWeight: '500',
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>{event.summary}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Scrollable time grid */}
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', position: 'relative' }}>
        <div style={{ display: 'flex', height: `${totalHeight}px`, position: 'relative' }}>
          {/* Time gutter */}
          <div style={{
            width: `${TIME_GUTTER}px`, flexShrink: 0,
            position: 'sticky', left: 0, background: '#FFFFFF', zIndex: 2,
            borderRight: '1px solid #F0EAE4',
          }}>
            {Array.from({ length: HOUR_END - HOUR_START }, (_, i) => (
              <div key={i} style={{
                height: `${HOUR_HEIGHT}px`, display: 'flex',
                alignItems: 'flex-start', justifyContent: 'flex-end',
                paddingRight: '8px', paddingTop: '2px',
              }}>
                <span style={{ fontSize: '10px', color: '#B0A09A', whiteSpace: 'nowrap' }}>
                  {formatHour(HOUR_START + i)}
                </span>
              </div>
            ))}
          </div>

          {/* Day columns */}
          {weekDays.map((day) => {
            const k = dateKey(day)
            const isToday = k === dateKey(today)
            const dayEvents = (timedEventsByDay[k] || []).filter(e => enabledCalendars[e.calendarLabel])

            return (
              <div key={k} style={{
                flex: 1, position: 'relative',
                borderLeft: '1px solid #F0EAE4',
                background: isToday ? '#FDFAF8' : 'transparent',
              }}>
                {Array.from({ length: HOUR_END - HOUR_START }, (_, i) => (
                  <div key={i} style={{
                    position: 'absolute', top: `${i * HOUR_HEIGHT}px`,
                    left: 0, right: 0, borderTop: '1px solid #F5F0E8',
                  }} />
                ))}

                {isToday && nowTop !== null && (
                  <div style={{
                    position: 'absolute', top: `${nowTop}px`,
                    left: 0, right: 0, height: '2px',
                    background: '#C4674F', zIndex: 3,
                  }}>
                    <div style={{
                      position: 'absolute', left: '-4px', top: '-4px',
                      width: '8px', height: '8px', borderRadius: '50%', background: '#C4674F',
                    }} />
                  </div>
                )}

                {dayEvents.map((event, ei) => {
                  const style = getEventStyle(event)
                  if (!style) return null
                  const start = parseLocalDate(event.start.dateTime)
                  const timeStr = start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
                  return (
                    <div key={ei} style={{
                      position: 'absolute',
                      top: `${style.top}px`,
                      height: `${style.height}px`,
                      left: '2px', right: '2px',
                      background: event.color + '20',
                      borderLeft: `3px solid ${event.color}`,
                      borderRadius: '4px',
                      padding: '2px 5px',
                      overflow: 'hidden',
                      zIndex: 1,
                    }}>
                      <div style={{
                        fontSize: '11px', fontWeight: '500', color: '#3D3530',
                        lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis',
                        whiteSpace: style.height > 32 ? 'normal' : 'nowrap',
                      }}>{event.summary}</div>
                      {style.height > 30 && (
                        <div style={{ fontSize: '10px', color: '#8C7B75', marginTop: '1px' }}>{timeStr}</div>
                      )}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}