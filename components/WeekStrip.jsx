'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import { useIdle } from '@/components/ScreensaverWrapper'

const HOUR_START = 5
const HOUR_END = 23
const HOUR_HEIGHT = 56
const TIME_GUTTER = 44
const DAY_MIN_WIDTH = 100
const DAYS_VISIBLE = 3
const FETCH_WINDOW = 14
const SCROLL_THRESHOLD = 200

function formatHour(h) {
  if (h === 0) return '12am'
  if (h < 12) return `${h}am`
  if (h === 12) return '12pm'
  return `${h - 12}pm`
}

function dateKey(date) {
  return date.toISOString().split('T')[0]
}

function parseLocalDate(str) {
  if (!str) return null
  if (str.includes('T')) return new Date(str)
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function addDays(date, n) {
  const d = new Date(date)
  d.setDate(d.getDate() + n)
  return d
}

export default function WeekStrip() {
  const [eventsByDay, setEventsByDay] = useState({})
  const [allDayEventsByDay, setAllDayEventsByDay] = useState({})
  const [days, setDays] = useState(() => {
    return Array.from({ length: FETCH_WINDOW }, (_, i) => addDays(new Date(), i))
  })
  const [fetchedRanges, setFetchedRanges] = useState([])
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef(null)
  const today = new Date()
  const idle = useIdle()

  useEffect(() => {
    if (!idle) fetchRange(today, addDays(today, FETCH_WINDOW))
    setTimeout(() => {
      if (scrollRef.current) {
        const currentHour = new Date().getHours()
        const scrollTop = Math.max(0, (currentHour - HOUR_START - 1) * HOUR_HEIGHT)
        scrollRef.current.scrollTop = scrollTop
      }
    }, 300)
  }, [idle])

  async function fetchRange(start, end) {
    const startKey = dateKey(start)
    const endKey = dateKey(end)
    const alreadyFetched = fetchedRanges.some(r => r.start <= startKey && r.end >= endKey)
    if (alreadyFetched || loading) return

    setLoading(true)
    try {
      const s = new Date(start)
      s.setHours(0, 0, 0, 0)
      const e = new Date(end)
      e.setHours(23, 59, 59, 999)

      const res = await fetch(`/api/calendar?timeMin=${s.toISOString()}&timeMax=${e.toISOString()}`)
      const data = await res.json()
      if (!Array.isArray(data)) return

      const newEventsByDay = {}
      const newAllDayByDay = {}

      data.forEach(cal => {
        (cal.events || []).forEach(event => {
          const isAllDay = !event.start?.dateTime
          const startDate = parseLocalDate(event.start?.dateTime || event.start?.date)
          const endDate = parseLocalDate(event.end?.dateTime || event.end?.date)
          if (!startDate) return

          if (isAllDay) {
            let cursor = new Date(startDate)
            const endBound = endDate ? new Date(endDate.getTime() - 86400000) : new Date(startDate)
            while (cursor <= endBound) {
              const k = dateKey(cursor)
              if (!newAllDayByDay[k]) newAllDayByDay[k] = []
              newAllDayByDay[k].push({
                ...event,
                color: cal.color,
                isStart: dateKey(cursor) === dateKey(startDate),
                isEnd: dateKey(cursor) === dateKey(endBound),
                spanKey: event.id,
              })
              cursor = addDays(cursor, 1)
            }
          } else {
            const k = dateKey(startDate)
            if (!newEventsByDay[k]) newEventsByDay[k] = []
            newEventsByDay[k].push({ ...event, color: cal.color })
          }
        })
      })

      setEventsByDay(prev => ({ ...prev, ...newEventsByDay }))
      setAllDayEventsByDay(prev => ({ ...prev, ...newAllDayByDay }))
      setFetchedRanges(prev => [...prev, { start: startKey, end: endKey }])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleHorizontalScroll = useCallback((e) => {
    const el = e.currentTarget
    const distanceFromRight = el.scrollWidth - el.scrollLeft - el.clientWidth
    if (distanceFromRight < SCROLL_THRESHOLD) {
      const lastDay = days[days.length - 1]
      const nextStart = addDays(lastDay, 1)
      const nextEnd = addDays(nextStart, FETCH_WINDOW)
      setDays(prev => [...prev, ...Array.from({ length: FETCH_WINDOW }, (_, i) => addDays(nextStart, i))])
      fetchRange(nextStart, nextEnd)
    }
  }, [days, loading])

  const totalHeight = (HOUR_END - HOUR_START) * HOUR_HEIGHT
  const now = new Date()
  const nowTop = now.getHours() >= HOUR_START && now.getHours() < HOUR_END
    ? (now.getHours() - HOUR_START + now.getMinutes() / 60) * HOUR_HEIGHT
    : null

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
    const height = Math.max((clampedEnd - clampedStart) * HOUR_HEIGHT, 20)
    return { top, height }
  }

  const maxAllDayRows = Math.max(0, ...days.map(d => (allDayEventsByDay[dateKey(d)] || []).length))
  const allDayBannerHeight = maxAllDayRows > 0 ? Math.max(28, maxAllDayRows * 24 + 8) : 0

  return (
    <div style={{
      background: '#FFFFFF',
      borderRadius: '16px',
      boxShadow: '0 1px 4px rgba(61,53,48,0.08)',
      border: '1px solid #E8E0D8',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      maxHeight: '420px',
    }}>
      <DayHeaderRow
        days={days}
        today={today}
        allDayEventsByDay={allDayEventsByDay}
        allDayBannerHeight={allDayBannerHeight}
        onScroll={handleHorizontalScroll}
        syncRef={scrollRef}
      />

      <div
        ref={scrollRef}
        onScroll={(e) => {
          if (scrollRef.current?._headerRef) {
            scrollRef.current._headerRef.scrollLeft = e.currentTarget.scrollLeft
          }
        }}
        style={{
          overflowY: 'auto',
          overflowX: 'auto',
          flex: 1,
        }}
      >
        <div style={{
          display: 'flex',
          width: `${TIME_GUTTER + days.length * DAY_MIN_WIDTH}px`,
          position: 'relative',
          height: `${totalHeight}px`,
        }}>
          <div style={{
            width: `${TIME_GUTTER}px`,
            flexShrink: 0,
            position: 'sticky',
            left: 0,
            background: '#FFFFFF',
            zIndex: 2,
            borderRight: '1px solid #F0EAE4',
          }}>
            {Array.from({ length: HOUR_END - HOUR_START }, (_, i) => (
              <div key={i} style={{
                height: `${HOUR_HEIGHT}px`,
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'flex-end',
                paddingRight: '6px',
                paddingTop: '2px',
              }}>
                <span style={{ fontSize: '9px', color: '#B0A09A', whiteSpace: 'nowrap' }}>
                  {formatHour(HOUR_START + i)}
                </span>
              </div>
            ))}
          </div>

          {days.map((day, dayIdx) => {
            const k = dateKey(day)
            const isToday = k === dateKey(today)
            const dayEvents = (eventsByDay[k] || [])

            return (
              <div key={k} style={{
                width: `${DAY_MIN_WIDTH}px`,
                flexShrink: 0,
                position: 'relative',
                borderRight: '1px solid #F0EAE4',
                background: isToday ? '#FDFAF8' : 'transparent',
              }}>
                {Array.from({ length: HOUR_END - HOUR_START }, (_, i) => (
                  <div key={i} style={{
                    position: 'absolute',
                    top: `${i * HOUR_HEIGHT}px`,
                    left: 0,
                    right: 0,
                    borderTop: '1px solid #F5F0E8',
                  }} />
                ))}

                {isToday && nowTop !== null && (
                  <div style={{
                    position: 'absolute',
                    top: `${nowTop}px`,
                    left: 0,
                    right: 0,
                    height: '2px',
                    background: '#C4674F',
                    zIndex: 3,
                  }}>
                    <div style={{
                      position: 'absolute',
                      left: '-4px',
                      top: '-4px',
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: '#C4674F',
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
                      left: '2px',
                      right: '2px',
                      background: event.color + '20',
                      borderLeft: `3px solid ${event.color}`,
                      borderRadius: '4px',
                      padding: '2px 4px',
                      overflow: 'hidden',
                      zIndex: 1,
                    }}>
                      <div style={{
                        fontSize: '10px',
                        fontWeight: '500',
                        color: '#3D3530',
                        lineHeight: 1.2,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: style.height > 30 ? 'normal' : 'nowrap',
                      }}>{event.summary}</div>
                      {style.height > 28 && (
                        <div style={{ fontSize: '9px', color: '#8C7B75', marginTop: '1px' }}>{timeStr}</div>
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

function DayHeaderRow({ days, today, allDayEventsByDay, allDayBannerHeight, onScroll, syncRef }) {
  const headerScrollRef = useRef(null)

  useEffect(() => {
    if (syncRef.current) {
      syncRef.current._headerRef = headerScrollRef.current
    }
  }, [syncRef])

  const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  return (
    <div style={{
      borderBottom: '1px solid #E8E0D8',
      background: '#FFFFFF',
      zIndex: 4,
      position: 'relative',
    }}>
      <div
        ref={headerScrollRef}
        onScroll={onScroll}
        style={{
          overflowX: 'auto',
          overflowY: 'hidden',
          scrollbarWidth: 'none',
        }}
      >
        <div style={{
          display: 'flex',
          width: `${TIME_GUTTER + days.length * DAY_MIN_WIDTH}px`,
        }}>
          <div style={{
            width: `${TIME_GUTTER}px`,
            flexShrink: 0,
            borderRight: '1px solid #F0EAE4',
          }} />

          {days.map((day) => {
            const k = dateKey(day)
            const isToday = k === dateKey(today)
            const allDayEvents = allDayEventsByDay[k] || []

            return (
              <div key={k} style={{
                width: `${DAY_MIN_WIDTH}px`,
                flexShrink: 0,
                borderRight: '1px solid #F0EAE4',
              }}>
                <div style={{
                  padding: '6px 4px 4px',
                  textAlign: 'center',
                }}>
                  <div style={{
                    fontSize: '10px',
                    color: isToday ? '#C4674F' : '#B0A09A',
                    fontWeight: '600',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                  }}>
                    {DAY_LABELS[day.getDay()]}
                  </div>
                  <div style={{
                    fontSize: '18px',
                    fontWeight: isToday ? '700' : '400',
                    color: isToday ? '#C4674F' : '#3D3530',
                    lineHeight: 1.1,
                  }}>
                    {day.getDate()}
                  </div>
                </div>

                {allDayBannerHeight > 0 && (
                  <div style={{ height: `${allDayBannerHeight}px`, padding: '2px' }}>
                    {allDayEvents.map((event, i) => (
                      <div key={i} style={{
                        height: '20px',
                        marginBottom: '2px',
                        background: event.color + '25',
                        borderLeft: event.isStart ? `3px solid ${event.color}` : 'none',
                        borderRight: event.isEnd ? undefined : 'none',
                        borderRadius: event.isStart ? '4px 0 0 4px' : event.isEnd ? '0 4px 4px 0' : '0',
                        padding: '2px 4px',
                        overflow: 'hidden',
                      }}>
                        {event.isStart && (
                          <span style={{
                            fontSize: '9px',
                            color: '#3D3530',
                            fontWeight: '500',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: 'block',
                          }}>{event.summary}</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}