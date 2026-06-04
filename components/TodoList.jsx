'use client'
import { useState, useEffect } from 'react'

const PEOPLE = ['Kevin', 'Lauren', 'Everly', 'Asher', 'Everyone']
const TABS = ['All', 'Kevin', 'Lauren', 'Everly', 'Asher']
const PERSON_COLORS = {
  Kevin: '#4A7FA5',
  Lauren: '#C4674F',
  Everly: '#B784A7',
  Asher: '#E8926A',
  Everyone: '#7A9E7E',
}

export default function TodoList() {
  const [tasks, setTasks] = useState([])
  const [input, setInput] = useState('')
  const [assignee, setAssignee] = useState('Kevin')
  const [filter, setFilter] = useState('All')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchTasks()
  }, [])

  async function fetchTasks() {
    try {
      const res = await fetch('/api/tasks')
      const data = await res.json()
      if (Array.isArray(data)) setTasks(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function addTask() {
    if (!input.trim()) return
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: input.trim(), assigned_to: assignee }),
    })
    const data = await res.json()
    setTasks(prev => [...prev, data])
    setInput('')
  }

  async function toggleTask(id, completed) {
    await fetch('/api/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, completed: !completed }),
    })
    setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t))
  }

  async function deleteTask(id) {
    await fetch('/api/tasks', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    setTasks(prev => prev.filter(t => t.id !== id))
  }

  const filtered = tasks.filter(t =>
    filter === 'All' || t.assigned_to === filter || t.assigned_to === 'Everyone'
  )
  const active = filtered.filter(t => !t.completed)
  const done = filtered.filter(t => t.completed)

  return (
    <div style={{
      background: '#FFFFFF',
      borderRadius: '16px',
      padding: '16px',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      overflowY: 'auto',
      boxShadow: '0 1px 4px rgba(61,53,48,0.08)',
      border: '1px solid #E8E0D8',
    }}>
      <h2 style={{ fontSize: '15px', fontWeight: '600', color: '#3D3530', marginBottom: '10px' }}>To-do</h2>

      <div style={{ display: 'flex', gap: '4px', marginBottom: '12px', flexWrap: 'wrap' }}>
        {TABS.map(tab => (
          <button key={tab} onClick={() => setFilter(tab)} style={{
            background: filter === tab ? '#C4674F' : 'none',
            border: `1px solid ${filter === tab ? '#C4674F' : '#E8E0D8'}`,
            color: filter === tab ? '#FFFFFF' : '#8C7B75',
            borderRadius: '20px',
            padding: '3px 10px',
            cursor: 'pointer',
            fontSize: '11px',
            fontWeight: filter === tab ? '600' : '400',
            transition: 'all 0.15s',
          }}>{tab}</button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '6px', marginBottom: '12px' }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addTask()}
          placeholder="Add a task..."
          style={{
            flex: 1,
            background: '#FAF7F2',
            border: '1px solid #E8E0D8',
            borderRadius: '8px',
            padding: '7px 10px',
            color: '#3D3530',
            fontSize: '12px',
            outline: 'none',
          }}
        />
        <select
          value={assignee}
          onChange={e => setAssignee(e.target.value)}
          style={{
            background: '#FAF7F2',
            border: '1px solid #E8E0D8',
            borderRadius: '8px',
            padding: '7px 6px',
            color: '#3D3530',
            fontSize: '12px',
            cursor: 'pointer',
            outline: 'none',
          }}
        >
          {PEOPLE.map(p => <option key={p}>{p}</option>)}
        </select>
        <button onClick={addTask} style={{
          background: '#C4674F',
          border: 'none',
          borderRadius: '8px',
          padding: '7px 13px',
          color: '#fff',
          fontSize: '18px',
          cursor: 'pointer',
          lineHeight: 1,
        }}>+</button>
      </div>

      {!loading && active.length === 0 && done.length === 0 && (
        <div style={{ color: '#B0A09A', fontSize: '12px' }}>No tasks.</div>
      )}

      <div style={{ flex: 1 }}>
        {active.map(task => (
          <div key={task.id} style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            padding: '7px 0', borderBottom: '1px solid #F0EAE4',
          }}>
            <button onClick={() => toggleTask(task.id, task.completed)} style={{
              width: '17px', height: '17px', borderRadius: '50%', flexShrink: 0,
              border: `2px solid ${PERSON_COLORS[task.assigned_to] || '#B0A09A'}`,
              background: 'none', cursor: 'pointer',
            }} />
            <span style={{ flex: 1, fontSize: '12px', color: '#3D3530' }}>{task.title}</span>
            <span style={{
              fontSize: '10px',
              color: PERSON_COLORS[task.assigned_to] || '#B0A09A',
              background: (PERSON_COLORS[task.assigned_to] || '#B0A09A') + '18',
              borderRadius: '10px', padding: '2px 7px', flexShrink: 0,
            }}>{task.assigned_to}</span>
            <button onClick={() => deleteTask(task.id)} style={{
              background: 'none', border: 'none', color: '#D4C4BC',
              cursor: 'pointer', fontSize: '16px', lineHeight: 1, padding: '0 2px',
            }}>×</button>
          </div>
        ))}

        {done.length > 0 && (
          <>
            <div style={{ fontSize: '10px', color: '#B0A09A', margin: '10px 0 6px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Completed
            </div>
            {done.map(task => (
              <div key={task.id} style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '6px 0', borderBottom: '1px solid #F0EAE4', opacity: 0.5,
              }}>
                <button onClick={() => toggleTask(task.id, task.completed)} style={{
                  width: '17px', height: '17px', borderRadius: '50%', flexShrink: 0,
                  border: 'none', background: '#D4C4BC', cursor: 'pointer',
                }} />
                <span style={{ flex: 1, fontSize: '12px', color: '#8C7B75', textDecoration: 'line-through' }}>{task.title}</span>
                <button onClick={() => deleteTask(task.id)} style={{
                  background: 'none', border: 'none', color: '#D4C4BC',
                  cursor: 'pointer', fontSize: '16px', lineHeight: 1, padding: '0 2px',
                }}>×</button>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  )
}