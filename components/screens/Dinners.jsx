import MealPlanner from '@/components/MealPlanner'

export default function Dinners() {
  return (
    <div style={{
      height: '100%',
      padding: '16px',
      display: 'flex',
      flexDirection: 'column',
      maxWidth: '600px',
      margin: '0 auto',
    }}>
      <MealPlanner />
    </div>
  )
}