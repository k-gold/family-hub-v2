'use client'
import { useState, useEffect } from 'react'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function getWeekDates() {
  const today = new Date()
  const sunday = new Date(today)
  sunday.setDate(today.getDate() - today.getDay())
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sunday)
    d.setDate(sunday.getDate() + i)
    return d
  })
}

function key(date) {
  return date.toISOString().split('T')[0]
}

export default function MealPlanner() {
  const [meals, setMeals] = useState({})
  const [editing, setEditing] = useState(null)
  const [inputVal, setInputVal] = useState('')
  const weekDates = getWeekDates()
  const today = new Date()

  useEffect(() => {
    fetchMeals()
  }, [])

  async function fetchMeals() {
    try {
      const res = await fetch('/api/meals')
      const data = await res.json()
      if (Array.isArray(data)) {
        const map = {}
        data.forEach(m => { map[m.meal_date] = m.title })
        setMeals(map)
      }
    } catch (err) {
      console.error(err)
    }
  }

  async function commitEdit(date) {
    const k = key(date)
    if (inputVal.trim()) {
      await fetch('/api/meals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meal_date: k, title: inputVal.trim() }),
      })
      setMeals(prev => ({ ...prev, [k]: inputVal.trim() }))
    } else {
      await deleteMeal(k)
    }
    setEditing(null)
    setInputVal('')
  }

  async function deleteMeal(k) {
    await fetch('/api/meals', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ meal_date: k }),
    })
    setMeals(prev => {
      const next = { ...prev }
      delete next[k]
      return next
    })
  }

  return (
    <div style={{
      background: '#FFFFFF',
      borderRadius: '16px',
      padding: '16px',
      boxShadow: '0 1px 4px rgba(61,53,48,0.08)',
      border: '1px solid #E8E0D8',
      overflowY: 'auto',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
    }}>
      <h2 style={{ fontSize: '15px', fontWeight: '600', color: '#3D3530', marginBottom: '12px' }}>
        Dinners this week
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto', flex: 1 }}>
        {weekDates.map((date, i) => {
          const k = key(date)
          const isToday = date.toDateString() === today.toDateString()
          const isEditing = editing === k
          const value = meals[k]

          return (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '8px 10px', borderRadius: '10px',
              background: isToday ? '#FDF3EF' : '#FAF7F2',
              border: `1px solid ${isToday ? '#C4674F' : '#E8E0D8'}`,
            }}>
              <div style={{ flexShrink: 0, width: '44px' }}>
                <div style={{
                  fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em',
                  fontWeight: '600', color: isToday ? '#C4674F' : '#B0A09A',
                }}>{DAYS[date.getDay()]}</div>
                <div style={{
                  fontSize: '18px', fontWeight: isToday ? '700' : '400',
                  color: isToday ? '#C4674F' : '#3D3530', lineHeight: 1.1,
                }}>{date.getDate()}</div>
              </div>

              <div style={{ flex: 1 }}>
                {isEditing ? (
                  <input
                    autoFocus
                    value={inputVal}
                    onChange={e => setInputVal(e.target.value)}
                    onBlur={() => commitEdit(date)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') commitEdit(date)
                      if (e.key === 'Escape') { setEditing(null); setInputVal('') }
                    }}
                    placeholder="What's for dinner?"
                    style={{
                      width: '100%', background: '#FFFFFF',
                      border: '1px solid #C4674F', borderRadius: '6px',
                      padding: '5px 8px', color: '#3D3530', fontSize: '13px',
                      outline: 'none', boxSizing: 'border-box',
                    }}
                  />
                ) : (
                  <div onClick={() => { setEditing(k); setInputVal(value || '') }} style={{
                    fontSize: '13px', color: value ? '#3D3530' : '#D4C4BC',
                    cursor: 'pointer', padding: '4px 0',
                  }}>
                    {value || 'Tap to add...'}
                  </div>
                )}
              </div>

              {value && !isEditing && (
                <button onClick={() => deleteMeal(k)} style={{
                  background: 'none', border: 'none', color: '#D4C4BC',
                  cursor: 'pointer', fontSize: '16px', lineHeight: 1, flexShrink: 0, padding: '0 2px',
                }}>×</button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}