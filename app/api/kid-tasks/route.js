import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET() {
  const [tasksRes, completionsRes] = await Promise.all([
    supabaseAdmin.from('kid_tasks').select('*').eq('active', true).order('created_at', { ascending: true }),
    supabaseAdmin.from('task_completions').select('*').eq('completed_date', new Date().toISOString().split('T')[0]),
  ])

  if (tasksRes.error) return NextResponse.json({ error: tasksRes.error.message }, { status: 500 })

  // Calculate streaks per child
  const children = ['Everly', 'Asher']
  const streaks = {}

  for (const child of children) {
    const childTasks = tasksRes.data.filter(t => t.assigned_to === child)
    if (childTasks.length === 0) { streaks[child] = 0; continue }

    const allCompletions = await supabaseAdmin
      .from('task_completions')
      .select('completed_date, task_id')
      .in('task_id', childTasks.map(t => t.id))
      .order('completed_date', { ascending: false })

    let streak = 0
    let checkDate = new Date()
    checkDate.setHours(0, 0, 0, 0)

    while (true) {
      const dateStr = checkDate.toISOString().split('T')[0]
      const completedOnDate = allCompletions.data.filter(c => c.completed_date === dateStr)
      const allDone = childTasks.every(t => completedOnDate.some(c => c.task_id === t.id))
      if (!allDone) break
      streak++
      checkDate.setDate(checkDate.getDate() - 1)
    }

    streaks[child] = streak
  }

  return NextResponse.json({
    tasks: tasksRes.data,
    completions: completionsRes.data,
    streaks,
  })
}

export async function POST(request) {
  const { assigned_to, title } = await request.json()
  const { data, error } = await supabaseAdmin
    .from('kid_tasks')
    .insert({ assigned_to, title, active: true })
    .select()
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function PATCH(request) {
  const { task_id, completed_date, completed } = await request.json()
  if (completed) {
    const { error } = await supabaseAdmin
      .from('task_completions')
      .upsert({ task_id, completed_date })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  } else {
    const { error } = await supabaseAdmin
      .from('task_completions')
      .delete()
      .eq('task_id', task_id)
      .eq('completed_date', completed_date)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ success: true })
}

export async function DELETE(request) {
  const { id } = await request.json()
  const { error } = await supabaseAdmin
    .from('kid_tasks')
    .update({ active: false })
    .eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}