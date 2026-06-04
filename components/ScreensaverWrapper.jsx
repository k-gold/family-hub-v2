'use client'
import { createContext, useContext, useState, useCallback } from 'react'
import Screensaver from './Screensaver'

export const IdleContext = createContext(false)
export function useIdle() { return useContext(IdleContext) }

export default function ScreensaverWrapper({ children }) {
  const [idle, setIdle] = useState(false)

  const handleIdle = useCallback(() => setIdle(true), [])
  const handleActive = useCallback(() => setIdle(false), [])

  return (
    <IdleContext.Provider value={idle}>
      {children}
      <Screensaver onIdle={handleIdle} onActive={handleActive} />
    </IdleContext.Provider>
  )
}