'use client'
import { useState, useEffect } from 'react'
import useWindowWidth from '@/lib/useWindowWidth'

const CHILD_COLORS = {
  Everly: '#B784A7',
  Asher: '#E8926A',
}

const TODAY = new Date().toISOString().split('T')[0]

export default function KidsTasks() {
  const [tasks, setTasks] = useState([])
  const [completions, setCompletions] = useState([])
  const [streaks, setStreaks] = useState({ Everly: 0, Asher: 0 })
  const [parentMode, setParentMode] = useState(false)
  const [newTask, setNewTask] = useState({ Everly: '', Asher: '' })
  const [loading, setLoading] = useState(true)
  const [animating, setAnimating] = useState({})
  const width = useWindowWidth()
  const isMobile = width !== null && width < 768

  useEffect(() => {
    fetchAll()
  }, [])

  async function fetchAll() {
    try {
      const res = await fetch('/api/kid-tasks')
      const data = await res.json()
      setTasks(data.tasks || [])
      setCompletions(data.completions || [])
      setStreaks(data.streaks || { Everly: 0, Asher: 0 })
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  function isComplete(taskId) {
    return completions.some(c => c.task_id === taskId && c.completed_date === TODAY)
  }

  function starsToday(child) {
    return tasks.filter(t => t.assigned_to === child && t.active && isComplete(t.id)).length
  }

  function totalTasks(child) {
    return tasks.filter(t => t.assigned_to === child && t.active).length
  }

  async function toggleTask(taskId) {
    const completed = isComplete(taskId)
    if (!completed) {
      setAnimating(prev => ({ ...prev, [taskId]: true }))
      setTimeout(() => setAnimating(prev => ({ ...prev, [taskId]: false })), 400)
    }
    await fetch('/api/kid-tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task_id: taskId, completed_date: TODAY, completed: !completed }),
    })
    if (completed) {
      setCompletions(prev => prev.filter(c => !(c.task_id === taskId && c.completed_date === TODAY)))
    } else {
      setCompletions(prev => [...prev, { task_id: taskId, completed_date: TODAY }])
    }
  }

  async function addTask(child) {
    const title = newTask[child].trim()
    if (!title) return
    const res = await fetch('/api/kid-tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assigned_to: child, title }),
    })
    const data = await res.json()
    setTasks(prev => [...prev, data])
    setNewTask(prev => ({ ...prev, [child]: '' }))
  }

  async function removeTask(id) {
    await fetch('/api/kid-tasks', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    setTasks(prev => prev.filter(t => t.id !== id))
  }

  if (loading) return (
    <div style={{ padding: '24px', color: '#B0A09A', fontSize: '13px' }}>Loading...</div>
  )

  return (
    <div style={{
      height: '100%',
      padding: '16px',
      overflowY: isMobile ? 'auto' : 'hidden',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ fontSize: '15px', fontWeight: '600', color: '#3D3530' }}>Today's Tasks</h2>
        <button
          onClick={() => setParentMode(p => !p)}
          style={{
            background: parentMode ? '#3D3530' : 'none',
            border: '1px solid #E8E0D8',
            borderRadius: '20px',
            padding: '3px 12px',
            fontSize: '11px',
            color: parentMode ? '#fff' : '#8C7B75',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          {parentMode ? 'Done editing' : 'Edit tasks'}
        </button>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
        gap: '12px',
        flex: isMobile ? 'none' : 1,
      }}>
        {['Everly', 'Asher'].map(child => {
          const color = CHILD_COLORS[child]
          const stars = starsToday(child)
          const total = totalTasks(child)
          const allDone = total > 0 && stars === total
          const childTasks = tasks.filter(t => t.assigned_to === child && t.active)

          return (
            <div key={child} style={{
              background: allDone ? color + '08' : '#FFFFFF',
              borderRadius: '16px',
              padding: '16px',
              boxShadow: '0 1px 4px rgba(61,53,48,0.08)',
              border: `1px solid ${allDone ? color + '50' : '#E8E0D8'}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              transition: 'all 0.4s ease',
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <div>
                  <div style={{
                    fontSize: '22px',
                    fontWeight: '700',
                    color,
                    letterSpacing: '-0.3px',
                  }}>{child}</div>
                  {streaks[child] > 0 ? (
                    <div style={{
                      display: 'inline-block',
                      marginTop: '4px',
                      background: color + '18',
                      borderRadius: '20px',
                      padding: '2px 8px',
                      fontSize: '11px',
                      color,
                      fontWeight: '500',
                    }}>
                      {streaks[child]} day streak
                    </div>
                  ) : (
                    <div style={{ fontSize: '11px', color: '#B0A09A', marginTop: '4px' }}>
                      No streak yet
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                  <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                    {Array.from({ length: total }).map((_, i) => (
                      <div key={i} style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: i < stars ? color : color + '28',
                        transition: 'background 0.3s',
                      }} />
                    ))}
                  </div>
                  <div style={{ fontSize: '11px', color: '#B0A09A' }}>
                    {allDone ? 'All done' : `${stars} of ${total}`}
                  </div>
                </div>
              </div>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {childTasks.length === 0 && (
                  <div style={{ fontSize: '12px', color: '#B0A09A' }}>No tasks yet.</div>
                )}
                {childTasks.map(task => {
                  const done = isComplete(task.id)
                  const isAnimating = animating[task.id]
                  return (
                    <div
                      key={task.id}
                      onClick={() => !parentMode && toggleTask(task.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: isMobile ? '14px 12px' : '10px 12px',
                        borderRadius: '10px',
                        background: done ? color + '10' : '#FAF7F2',
                        border: `1px solid ${done ? color + '35' : '#E8E0D8'}`,
                        cursor: parentMode ? 'default' : 'pointer',
                        transition: 'all 0.2s',
                        transform: isAnimating ? 'scale(1.015)' : 'scale(1)',
                      }}
                    >
                      <div style={{
                        width: isMobile ? '24px' : '20px',
                        height: isMobile ? '24px' : '20px',
                        borderRadius: '50%',
                        border: `2px solid ${done ? color : '#D4C4BC'}`,
                        background: done ? color : 'none',
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#fff',
                        fontSize: '11px',
                        transition: 'all 0.2s',
                      }}>
                        {done && '✓'}
                      </div>
                      <span style={{
                        flex: 1,
                        fontSize: isMobile ? '15px' : '13px',
                        color: done ? '#B0A09A' : '#3D3530',
                        textDecoration: done ? 'line-through' : 'none',
                        transition: 'all 0.2s',
                      }}>
                        {task.title}
                      </span>
                      {parentMode && (
                        <button
                          onClick={e => { e.stopPropagation(); removeTask(task.id) }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#D4C4BC',
                            cursor: 'pointer',
                            fontSize: '18px',
                            lineHeight: 1,
                            padding: '0 4px',
                          }}
                        >×</button>
                      )}
                    </div>
                  )
                })}
              </div>

              {parentMode && (
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input
                    value={newTask[child]}
                    onChange={e => setNewTask(prev => ({ ...prev, [child]: e.target.value }))}
                    onKeyDown={e => e.key === 'Enter' && addTask(child)}
                    placeholder={`Add task for ${child}...`}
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
                    onClick={() => addTask(child)}
                    style={{
                      background: color,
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
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}