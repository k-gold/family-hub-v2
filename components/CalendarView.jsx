'use client'
import { useState, useEffect } from 'react'
import { CALENDARS } from '@/config/calendars'
import { useIdle } from '@/components/ScreensaverWrapper'

function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
}

function startOfDay(d) {
  const n = new Date(d)
  n.setHours(0, 0, 0, 0)
  return n
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

export default function CalendarView() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [monthDate, setMonthDate] = useState(new Date())
  const [enabledCalendars, setEnabledCalendars] = useState(
    Object.fromEntries(CALENDARS.map(c => [c.label, true]))
  )

  const idle = useIdle()

  useEffect(() => {
    fetchEvents()
    const interval = setInterval(() => {
      if (!idle) fetchEvents()
    }, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [monthDate, idle])

  async function fetchEvents() {
    const year = monthDate.getFullYear()
    const month = monthDate.getMonth()
    const start = new Date(year, month, 1)
    const end = new Date(year, month + 1, 0)
    start.setDate(start.getDate() - 7)
    end.setDate(end.getDate() + 7)

    try {
      const res = await fetch(`/api/calendar?timeMin=${start.toISOString()}&timeMax=${end.toISOString()}`)
      const data = await res.json()
      if (Array.isArray(data)) {
        const flat = data.flatMap(cal =>
          (cal.events || []).map(event => ({
            ...event,
            calendarColor: cal.color,
            calendarLabel: cal.label,
            calendarId: cal.calendarId,
          }))
        )
        setEvents(flat)
      }
    } catch (err) {
      console.error('Error fetching events:', err)
    } finally {
      setLoading(false)
    }
  }

  function toggleCalendar(label) {
    setEnabledCalendars(prev => ({ ...prev, [label]: !prev[label] }))
  }

  const visibleEvents = events.filter(e => enabledCalendars[e.calendarLabel])
  const year = monthDate.getFullYear()
  const month = monthDate.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const today = new Date()

  const cells = Array.from({ length: 42 }, (_, i) => {
    const dayNum = i - firstDay + 1
    if (dayNum < 1 || dayNum > daysInMonth) return null
    return new Date(year, month, dayNum)
  })

  function parseDate(str) {
    if (!str) return null
    if (str.includes('T')) return new Date(str)
    const [year, month, day] = str.split('-').map(Number)
    return new Date(year, month - 1, day)
  }

  function getEventSpan(event) {
    const rawStart = parseDate(event.start.dateTime || event.start.date)
    const rawEnd = event.end.dateTime
      ? parseDate(event.end.dateTime)
      : new Date(parseDate(event.end.date).getTime() - 86400000)
    const start = startOfDay(rawStart)
    const end = startOfDay(rawEnd)
    return { start, end, isMultiDay: end > start }
  }

  function buildWeekRows() {
    const rows = []
    for (let row = 0; row < 6; row++) {
      const weekCells = cells.slice(row * 7, row * 7 + 7)
      const weekStart = weekCells.find(Boolean)
      const weekEnd = weekCells.filter(Boolean).slice(-1)[0]
      if (!weekStart) continue

      const gridSunday = new Date(weekStart)
      gridSunday.setDate(weekStart.getDate() - weekStart.getDay())
      const ws = startOfDay(gridSunday)
      const we = startOfDay(weekEnd)

      const weekEvents = visibleEvents.filter(event => {
        const { start, end } = getEventSpan(event)
        return start <= we && end >= ws
      })

      weekEvents.sort((a, b) => {
        const aSpan = getEventSpan(a)
        const bSpan = getEventSpan(b)
        const aDays = (aSpan.end - aSpan.start) / 86400000
        const bDays = (bSpan.end - bSpan.start) / 86400000
        if (bDays !== aDays) return bDays - aDays
        return aSpan.start - bSpan.start
      })

      const tracks = []
      const eventTracks = weekEvents.map(event => {
        const { start, end } = getEventSpan(event)
        const clampedStart = start < ws ? ws : start
        const clampedEnd = end > we ? we : end

        const startCol = Math.max(0, Math.round((clampedStart - ws) / 86400000))
        const endCol = Math.min(6, Math.round((clampedEnd - ws) / 86400000))

        let track = 0
        while (true) {
          if (!tracks[track]) { tracks[track] = []; break }
          const conflicts = tracks[track].some(e => {
            const es = getEventSpan(e)
            const eStart = Math.max(0, Math.round((Math.max(es.start, ws) - ws) / 86400000))
            const eEnd = Math.min(6, Math.round((Math.min(es.end, we) - ws) / 86400000))
            return !(endCol < eStart || startCol > eEnd)
          })
          if (!conflicts) break
          track++
        }
        tracks[track].push(event)
        return { event, track, startCol, endCol }
      })

      rows.push({ weekCells, eventTracks, trackCount: tracks.length })
    }
    return rows
  }

  const weekRows = buildWeekRows()
  const ROW_HEADER = 28
  const TRACK_HEIGHT = 22
  const TRACK_GAP = 2
  const ROW_PADDING = 6
  const MAX_TRACKS = 3

  if (loading) return (
    <div style={{ background: '#FFFFFF', borderRadius: '16px', padding: '16px', height: '100%', color: '#8C7B75', boxShadow: '0 1px 4px rgba(61,53,48,0.08)', border: '1px solid #E8E0D8' }}>
      Loading events...
    </div>
  )

  return (
    <div style={{
      background: '#FFFFFF',
      borderRadius: '16px',
      padding: '16px',
      height: '100%',
      overflowY: 'auto',
      boxShadow: '0 1px 4px rgba(61,53,48,0.08)',
      border: '1px solid #E8E0D8',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {CALENDARS.map(cal => (
            <button
              key={cal.label}
              onClick={() => !cal.placeholder && toggleCalendar(cal.label)}
              title={cal.placeholder ? 'Coming soon' : undefined}
              style={{
                display: 'flex', alignItems: 'center', gap: '5px',
                background: enabledCalendars[cal.label] ? cal.color + '15' : '#F5F0E8',
                border: `1px solid ${enabledCalendars[cal.label] ? cal.color : '#E8E0D8'}`,
                borderRadius: '20px',
                padding: '4px 12px',
                cursor: cal.placeholder ? 'default' : 'pointer',
                fontSize: '12px',
                color: enabledCalendars[cal.label] ? '#3D3530' : '#B0A09A',
                opacity: cal.placeholder ? 0.45 : 1,
                transition: 'all 0.15s',
              }}>
              <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: enabledCalendars[cal.label] ? cal.color : '#D4C4BC' }} />
              {cal.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button onClick={() => setMonthDate(new Date(year, month - 1, 1))} style={{
            background: 'none', border: '1px solid #E8E0D8', color: '#8C7B75',
            borderRadius: '8px', padding: '4px 14px', cursor: 'pointer', fontSize: '18px', lineHeight: 1,
          }}>‹</button>
          <span style={{ fontSize: '15px', color: '#3D3530', fontWeight: '600', minWidth: '140px', textAlign: 'center' }}>
            {MONTHS[month]} {year}
          </span>
          <button onClick={() => setMonthDate(new Date(year, month + 1, 1))} style={{
            background: 'none', border: '1px solid #E8E0D8', color: '#8C7B75',
            borderRadius: '8px', padding: '4px 14px', cursor: 'pointer', fontSize: '18px', lineHeight: 1,
          }}>›</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', marginBottom: '4px' }}>
        {DAYS.map(d => (
          <div key={d} style={{
            textAlign: 'center', fontSize: '11px', color: '#B0A09A',
            textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '600', padding: '4px 0',
          }}>{d}</div>
        ))}
      </div>

      {weekRows.map((row, rowIdx) => {
        const visibleTracks = Math.min(row.trackCount, MAX_TRACKS)
        const rowHeight = ROW_HEADER + visibleTracks * (TRACK_HEIGHT + TRACK_GAP) + ROW_PADDING
        return (
          <div key={rowIdx} style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            position: 'relative',
            height: `${rowHeight}px`,
            marginBottom: '3px',
          }}>
            {row.weekCells.map((day, colIdx) => {
              const isToday = day && sameDay(day, today)
              return (
                <div key={colIdx} style={{
                  height: '100%',
                  background: isToday ? '#FDF3EF' : '#FAFAF8',
                  border: `1px solid ${isToday ? '#C4674F' : '#E8E0D8'}`,
                  borderRadius: '8px',
                  padding: '4px 6px',
                  opacity: day !== null ? 1 : 0,
                  marginRight: colIdx < 6 ? '3px' : '0',
                }}>
                  {day && (
                    <div style={{
                      fontSize: '13px',
                      fontWeight: isToday ? '700' : '400',
                      color: isToday ? '#C4674F' : '#8C7B75',
                      textAlign: 'right',
                    }}>{day.getDate()}</div>
                  )}
                </div>
              )
            })}

            <div style={{ position: 'absolute', top: `${ROW_HEADER}px`, left: 0, right: 0, pointerEvents: 'none' }}>
              {row.eventTracks
                .filter(({ track }) => track < MAX_TRACKS)
                .map(({ event, track, startCol, endCol }, i) => {
                  const colWidth = 100 / 7
                  const left = startCol * colWidth
                  const width = (endCol - startCol + 1) * colWidth
                  const top = track * (TRACK_HEIGHT + TRACK_GAP)
                  const isMultiDay = endCol > startCol
                  return (
                    <div key={i} style={{
                      position: 'absolute',
                      left: `calc(${left}% + 3px)`,
                      width: `calc(${width}% - 6px)`,
                      top: `${top}px`,
                      height: `${TRACK_HEIGHT}px`,
                      background: event.calendarColor + (isMultiDay ? '30' : '18'),
                      borderLeft: `3px solid ${event.calendarColor}`,
                      borderRadius: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: isMultiDay ? 'center' : 'flex-start',
                      padding: '0 5px',
                      overflow: 'hidden',
                      pointerEvents: 'auto',
                      cursor: 'default',
                    }}>
                      <span style={{
                        fontSize: '11px',
                        color: '#3D3530',
                        fontWeight: isMultiDay ? '500' : '400',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}>{event.summary}</span>
                    </div>
                  )
                })}

              {row.weekCells.map((day, colIdx) => {
                if (!day) return null
                const overflowCount = row.eventTracks.filter(({ startCol, endCol, track }) =>
                  track >= MAX_TRACKS && colIdx >= startCol && colIdx <= endCol
                ).length
                if (!overflowCount) return null
                const colWidth = 100 / 7
                return (
                  <div key={`overflow-${colIdx}`} style={{
                    position: 'absolute',
                    left: `calc(${colIdx * colWidth}% + 3px)`,
                    width: `calc(${colWidth}% - 6px)`,
                    top: `${MAX_TRACKS * (TRACK_HEIGHT + TRACK_GAP)}px`,
                    fontSize: '10px',
                    color: '#B0A09A',
                    paddingLeft: '4px',
                  }}>+{overflowCount} more</div>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}