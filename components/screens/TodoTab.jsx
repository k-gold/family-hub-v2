import TodoList from '@/components/TodoList'

export default function TodoTab() {
  return (
    <div style={{
      height: '100%',
      padding: '16px',
      display: 'flex',
      flexDirection: 'column',
      maxWidth: '600px',
      margin: '0 auto',
    }}>
      <TodoList />
    </div>
  )
}