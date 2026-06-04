'use client'
import { useState, useEffect } from 'react'
import useWindowWidth from '@/lib/useWindowWidth'
import { useIdle } from '@/components/ScreensaverWrapper'

export default function GroceryList() {
  const [items, setItems] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const width = useWindowWidth()
  const isMobile = width !== null && width < 768
  const idle = useIdle()

  useEffect(() => {
    fetchItems()
    const interval = setInterval(() => {
      if (!idle) fetchItems()
    }, 30 * 1000)
    return () => clearInterval(interval)
  }, [idle])

  async function fetchItems() {
    try {
      const res = await fetch('/api/grocery')
      const data = await res.json()
      if (Array.isArray(data)) setItems(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function addItem() {
    if (!input.trim()) return
    const res = await fetch('/api/grocery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: input.trim() }),
    })
    const data = await res.json()
    setItems(prev => [data, ...prev])
    setInput('')
  }

  async function toggleItem(id, checked) {
    await fetch('/api/grocery', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, checked: !checked }),
    })
    setItems(prev => prev.map(i => i.id === id ? { ...i, checked: !i.checked } : i))
  }

  async function deleteItem(id) {
    await fetch('/api/grocery', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    setItems(prev => prev.filter(i => i.id !== id))
  }

  async function clearChecked() {
    const checked = items.filter(i => i.checked)
    await Promise.all(checked.map(i =>
      fetch('/api/grocery', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: i.id }),
      })
    ))
    setItems(prev => prev.filter(i => !i.checked))
  }

  const unchecked = items.filter(i => !i.checked)
  const checked = items.filter(i => i.checked)

  return (
    <div style={{
      height: '100%',
      padding: isMobile ? '12px' : '16px',
      display: 'flex',
      flexDirection: 'column',
      maxWidth: isMobile ? '100%' : '600px',
      margin: '0 auto',
    }}>
      <div style={{
        background: '#FFFFFF',
        borderRadius: '16px',
        padding: '16px',
        boxShadow: '0 1px 4px rgba(61,53,48,0.08)',
        border: '1px solid #E8E0D8',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: '600', color: '#3D3530' }}>Grocery List</h2>
          {checked.length > 0 && (
            <button
              onClick={clearChecked}
              style={{
                background: 'none',
                border: '1px solid #E8E0D8',
                borderRadius: '20px',
                padding: '3px 10px',
                fontSize: '11px',
                color: '#8C7B75',
                cursor: 'pointer',
              }}
            >
              Clear {checked.length} done
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '6px', marginBottom: '14px' }}>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addItem()}
            placeholder="Add an item..."
            style={{
              flex: 1,
              background: '#FAF7F2',
              border: '1px solid #E8E0D8',
              borderRadius: '8px',
              padding: isMobile ? '10px 12px' : '7px 10px',
              color: '#3D3530',
              fontSize: isMobile ? '16px' : '12px',
              outline: 'none',
            }}
          />
          <button
            onClick={addItem}
            style={{
              background: '#C4674F',
              border: 'none',
              borderRadius: '8px',
              padding: isMobile ? '10px 18px' : '7px 13px',
              color: '#fff',
              fontSize: '18px',
              cursor: 'pointer',
              lineHeight: 1,
            }}
          >+</button>
        </div>

        {loading && (
          <div style={{ color: '#B0A09A', fontSize: '12px' }}>Loading...</div>
        )}

        {!loading && unchecked.length === 0 && checked.length === 0 && (
          <div style={{ color: '#B0A09A', fontSize: '12px' }}>No items yet.</div>
        )}

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {unchecked.map(item => (
            <div key={item.id} style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: isMobile ? '12px 0' : '7px 0',
              borderBottom: '1px solid #F0EAE4',
            }}>
              <button
                onClick={() => toggleItem(item.id, item.checked)}
                style={{
                  width: isMobile ? '22px' : '17px',
                  height: isMobile ? '22px' : '17px',
                  borderRadius: '50%',
                  border: '2px solid #C4674F',
                  background: 'none',
                  flexShrink: 0,
                  cursor: 'pointer',
                }}
              />
              <span style={{ flex: 1, fontSize: isMobile ? '15px' : '12px', color: '#3D3530' }}>{item.name}</span>
              <button
                onClick={() => deleteItem(item.id)}
                style={{ background: 'none', border: 'none', color: '#D4C4BC', cursor: 'pointer', fontSize: '18px', lineHeight: 1, padding: '0 4px' }}
              >×</button>
            </div>
          ))}

          {checked.length > 0 && (
            <>
              <div style={{ fontSize: '10px', color: '#B0A09A', margin: '10px 0 6px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                In cart
              </div>
              {checked.map(item => (
                <div key={item.id} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: isMobile ? '12px 0' : '6px 0',
                  borderBottom: '1px solid #F0EAE4',
                  opacity: 0.5,
                }}>
                  <button
                    onClick={() => toggleItem(item.id, item.checked)}
                    style={{
                      width: isMobile ? '22px' : '17px',
                      height: isMobile ? '22px' : '17px',
                      borderRadius: '50%',
                      border: 'none',
                      background: '#C4674F',
                      flexShrink: 0,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontSize: '10px',
                    }}
                  >✓</button>
                  <span style={{ flex: 1, fontSize: isMobile ? '15px' : '12px', color: '#8C7B75', textDecoration: 'line-through' }}>{item.name}</span>
                  <button
                    onClick={() => deleteItem(item.id)}
                    style={{ background: 'none', border: 'none', color: '#D4C4BC', cursor: 'pointer', fontSize: '18px', lineHeight: 1, padding: '0 4px' }}
                  >×</button>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  )
}