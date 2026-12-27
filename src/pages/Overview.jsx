import { lazy, Suspense } from 'react'
import SectionCards from '../components/SectionCards.jsx'
import DashboardTable from '../components/DashboardTable.jsx'

const ChartAreaInteractive = lazy(() => import('../components/ChartAreaInteractive.jsx'))

export default function Overview({ students, visible, scale, listProps, go }) {
  return <>
    <div className="summary-heading"><h2>Academic summary</h2><p>Key figures from the current academic records.</p></div>
    <SectionCards students={students} scale={scale}/>
    <Suspense fallback={<section className="panel padded muted">Loading academic performance...</section>}>
      <ChartAreaInteractive students={students}/>
    </Suspense>
    <DashboardTable students={visible} listProps={listProps} go={go}/>
  </>
}
