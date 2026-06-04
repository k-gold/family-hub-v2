'use client'
import { useState } from 'react'
import useWindowWidth from '@/lib/useWindowWidth'
import BottomNav from '@/components/BottomNav'
import GroceryList from '@/components/screens/GroceryList'
import KidsTasks from '@/components/screens/KidsTasks'
import TodoTab from '@/components/screens/TodoTab'
import Dinners from '@/components/screens/Dinners'
import WeatherClock from '@/components/WeatherClock'
import CalendarView from '@/components/CalendarView'
import TabletWeekView from '@/components/TabletWeekView'
import TodoList from '@/components/TodoList'
import MealPlanner from '@/components/MealPlanner'
import WeekStrip from '@/components/WeekStrip'

export default function Home() {
  const [tab, setTab] = useState('home')
  const width = useWindowWidth()
  const isMobile = width !== null && width < 768

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <main style={{ flex: 1, overflow: 'hidden', paddingBottom: 'calc(64px + env(safe-area-inset-bottom))' }}>
        {tab === 'home' && (isMobile ? <MobileHome /> : <TabletHome />)}
        {tab === 'todo' && <TodoTab />}
        {tab === 'dinners' && <Dinners />}
        {tab === 'grocery' && <GroceryList />}
        {tab === 'kids' && <KidsTasks />}
      </main>
      <BottomNav active={tab} onChange={setTab} />
    </div>
  )
}

function TabletHome() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [calView, setCalView] = useState('week')

  return (
    <div style={{
      height: '100%',
      display: 'grid',
      gridTemplateColumns: sidebarOpen ? '1fr 260px' : '1fr 28px',
      gridTemplateRows: 'auto auto 1fr',
      gap: '12px',
      padding: '12px',
      transition: 'grid-template-columns 0.3s ease',
    }}>
      {/* Weather bar */}
      <div style={{ gridColumn: '1 / -1' }}>
        <WeatherClock />
      </div>

      {/* View toggle */}
      <div style={{ gridColumn: '1 / 2', display: 'flex', justifyContent: 'flex-end' }}>
        <div style={{
          display: 'flex',
          background: '#F5F0E8',
          borderRadius: '8px',
          padding: '2px',
          gap: '2px',
        }}>
          {['week', 'month'].map(v => (
            <button
              key={v}
              onClick={() => setCalView(v)}
              style={{
                background: calView === v ? '#FFFFFF' : 'transparent',
                border: 'none',
                borderRadius: '6px',
                padding: '4px 10px',
                fontSize: '12px',
                fontWeight: calView === v ? '600' : '400',
                color: calView === v ? '#3D3530' : '#8C7B75',
                cursor: 'pointer',
                boxShadow: calView === v ? '0 1px 3px rgba(61,53,48,0.1)' : 'none',
                transition: 'all 0.15s',
              }}
            >
              {v.charAt(0).toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Toggle row spacer for sidebar column */}
      <div style={{ gridColumn: '2 / 3' }} />

      {/* Calendar panel */}
      <div style={{ overflow: 'hidden', minHeight: 0 }}>
        {calView === 'week' ? <TabletWeekView /> : <CalendarView />}
      </div>

      {/* Sidebar */}
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, position: 'relative' }}>
        <button
          onClick={() => setSidebarOpen(o => !o)}
          style={{
            position: 'absolute',
            top: '50%',
            left: '-14px',
            transform: 'translateY(-50%)',
            width: '28px',
            height: '28px',
            borderRadius: '50%',
            background: '#FFFFFF',
            border: '1px solid #E8E0D8',
            boxShadow: '0 1px 4px rgba(61,53,48,0.12)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px',
            color: '#8C7B75',
            zIndex: 10,
            transition: 'all 0.3s',
          }}
        >
          {sidebarOpen ? '›' : '‹'}
        </button>

        {sidebarOpen && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', height: '100%' }}>
            <div style={{ flex: '0 0 40%', minHeight: 0, overflow: 'hidden' }}>
              <TodoList />
            </div>
            <div style={{ flex: '0 0 calc(60% - 12px)', minHeight: 0, overflow: 'hidden' }}>
              <MealPlanner />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function MobileHome() {
  return (
    <div style={{
      height: '100%',
      overflowY: 'auto',
      padding: '16px',
      paddingTop: 'max(24px, calc(env(safe-area-inset-top) + 16px))',
      paddingBottom: '16px',
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
    }}>
      <WeekStrip />
      <TodoList />
      <MealPlanner />
    </div>
  )
}