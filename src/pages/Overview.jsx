import SectionCards from '../components/SectionCards.jsx'
import ChartAreaInteractive from '../components/ChartAreaInteractive.jsx'
import DashboardTable from '../components/DashboardTable.jsx'

export default function Overview({ students, visible, scale, listProps, go }) {
  return <>
    <SectionCards students={students} scale={scale}/>
    <ChartAreaInteractive students={students}/>
    <DashboardTable students={visible} listProps={listProps} go={go}/>
  </>
}
