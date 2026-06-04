'use client'
import { useState, useEffect, useRef, useCallback } from 'react'

const INACTIVITY_MS = 5 * 60 * 1000
const PHOTO_INTERVAL_MS = 20 * 1000
const FADE_DURATION_MS = 1500

function formatTime(date) {
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

function formatDate(date) {
  return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
}

export default function Screensaver({ onActive, onIdle }) {
  const [visible, setVisible] = useState(false)
  const [photos, setPhotos] = useState([])
  const [idxA, setIdxA] = useState(0)
  const [idxB, setIdxB] = useState(1)
  const [activeLayer, setActiveLayer] = useState('a') // 'a' or 'b'
  const [fading, setFading] = useState(false)
  const [time, setTime] = useState(new Date())
  const inactivityTimer = useRef(null)
  const photoTimer = useRef(null)
  const fadingRef = useRef(false)

  useEffect(() => {
    fetch('/api/photos')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          const shuffled = [...data].sort(() => Math.random() - 0.5)
          setPhotos(shuffled)
        }
      })
  }, [])

  useEffect(() => {
    const tick = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(tick)
  }, [])

  const showScreensaver = useCallback(() => {
    setVisible(true)
    onIdle?.()
  }, [onIdle])

  const hideScreensaver = useCallback(() => {
    setVisible(false)
    onActive?.()
    resetInactivityTimer()
  }, [onActive])

  function resetInactivityTimer() {
    clearTimeout(inactivityTimer.current)
    inactivityTimer.current = setTimeout(showScreensaver, INACTIVITY_MS)
  }

  useEffect(() => {
    const events = ['mousemove', 'mousedown', 'touchstart', 'keydown', 'scroll']
    function handleActivity() {
      if (!visible) resetInactivityTimer()
    }
    events.forEach(e => window.addEventListener(e, handleActivity, { passive: true }))
    resetInactivityTimer()
    return () => {
      events.forEach(e => window.removeEventListener(e, handleActivity))
      clearTimeout(inactivityTimer.current)
    }
  }, [visible])

  useEffect(() => {
    if (!visible || photos.length < 2) return

    photoTimer.current = setInterval(() => {
      if (fadingRef.current) return
      fadingRef.current = true
      setFading(true)

      setTimeout(() => {
        setActiveLayer(prev => {
          const next = prev === 'a' ? 'b' : 'a'
          if (next === 'b') {
            setIdxB(i => (i + 2) % photos.length)
          } else {
            setIdxA(i => (i + 2) % photos.length)
          }
          return next
        })
        setFading(false)
        fadingRef.current = false
      }, FADE_DURATION_MS)
    }, PHOTO_INTERVAL_MS)

    return () => clearInterval(photoTimer.current)
  }, [visible, photos])

  if (!visible) return null

  const photoA = photos[idxA]?.url
  const photoB = photos[idxB]?.url

  return (
    <div
      onClick={hideScreensaver}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: '#111111',
        cursor: 'none',
        userSelect: 'none',
      }}
    >
      {/* Layer A */}
      {photoA && (
        <div style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(${photoA})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          opacity: activeLayer === 'a' ? 1 : 0,
          transition: `opacity ${FADE_DURATION_MS}ms ease`,
          zIndex: 1,
        }} />
      )}

      {/* Layer B */}
      {photoB && (
        <div style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(${photoB})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          opacity: activeLayer === 'b' ? 1 : 0,
          transition: `opacity ${FADE_DURATION_MS}ms ease`,
          zIndex: 1,
        }} />
      )}

      {/* Dark overlay -- above photos, below clock */}
      <div style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(0,0,0,0.35)',
        zIndex: 2,
      }} />

      {/* Clock -- always on top */}
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        zIndex: 3,
      }}>
        <div style={{
          fontSize: '96px',
          fontWeight: '200',
          color: '#FFFFFF',
          letterSpacing: '-2px',
          lineHeight: 1,
          fontVariantNumeric: 'tabular-nums',
        }}>
          {formatTime(time)}
        </div>
        <div style={{
          fontSize: '22px',
          fontWeight: '300',
          color: 'rgba(255,255,255,0.7)',
          letterSpacing: '0.04em',
        }}>
          {formatDate(time)}
        </div>
      </div>
    </div>
  )
}