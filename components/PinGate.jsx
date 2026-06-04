'use client'
import { useState, useEffect } from 'react'

const UNLOCK_DURATION_MS = 30 * 24 * 60 * 60 * 1000 // 30 days

export default function PinGate({ children }) {
  const [unlocked, setUnlocked] = useState(false)
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem('family-hub-unlocked')
    if (stored) {
      const { timestamp } = JSON.parse(stored)
      if (Date.now() - timestamp < UNLOCK_DURATION_MS) {
        setUnlocked(true)
      } else {
        localStorage.removeItem('family-hub-unlocked')
      }
    }
    setReady(true)
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    const res = await fetch('/api/pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    })
    if (res.ok) {
      localStorage.setItem('family-hub-unlocked', JSON.stringify({ timestamp: Date.now() }))
      setUnlocked(true)
    } else {
      setError(true)
      setPin('')
    }
  }

  if (!ready) return null

  if (unlocked) return children

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      background: '#F5F0E8',
    }}>
      <h1 style={{ color: '#3D3530', marginBottom: '24px', fontSize: '24px', fontWeight: '600' }}>
        Family Hub
      </h1>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
        <input
          type="password"
          inputMode="numeric"
          maxLength={6}
          value={pin}
          onChange={e => { setPin(e.target.value); setError(false) }}
          placeholder="Enter PIN"
          style={{
            fontSize: '24px',
            padding: '12px 20px',
            borderRadius: '12px',
            border: error ? '2px solid #C4674F' : '2px solid #E8E0D8',
            background: '#fff',
            textAlign: 'center',
            width: '180px',
            letterSpacing: '8px',
            outline: 'none',
          }}
          autoFocus
        />
        {error && <p style={{ color: '#C4674F', margin: 0, fontSize: '13px' }}>Incorrect PIN</p>}
        <button
          type="submit"
          style={{
            background: '#C4674F',
            color: '#fff',
            border: 'none',
            borderRadius: '12px',
            padding: '12px 32px',
            fontSize: '16px',
            cursor: 'pointer',
          }}
        >
          Unlock
        </button>
      </form>
    </div>
  )
}