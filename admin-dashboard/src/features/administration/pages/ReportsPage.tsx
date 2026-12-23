import { useCallback, useState } from 'react'
import { fetchReports } from '../api'
import { AccessMessage, DataState, PageHeader, RangeControls, RevenueOverview, SampleNotice, StatusBreakdown } from '../components'
import { recentRange } from '../format'
import { sampleReports } from '../sampleData'
import { useAdministrationAccess, useAdministrationQuery } from '../useAdministration'
import styles from '../Administration.module.css'

export function ReportsPage() {
  const { mode, token } = useAdministrationAccess()
  const [range, setRange] = useState(() => recentRange())
  const load = useCallback((signal: AbortSignal) => mode === 'sample'
    ? Promise.resolve(sampleReports(range)) : fetchReports(range, token, signal), [mode, range, token])
  const { data, loading, error, refresh } = useAdministrationQuery(load, mode !== 'blocked')

  return <main className={styles.page}>
    <PageHeader title="Reports">
      {mode !== 'blocked' && <RangeControls range={range} onChange={setRange} onRefresh={refresh} loading={loading} />}
    </PageHeader>
    {mode === 'blocked' ? <AccessMessage /> : <>
      {mode === 'sample' && <SampleNotice />}
      <p className={styles.muted}>Reports use the selected UTC record-creation dates and current recorded statuses.</p>
      <DataState loading={loading} error={error} retry={refresh} />
      {data && <>
        <RevenueOverview revenue={data.revenue} range={data.range} showRefunds />
        <div className={styles.reportGrid}>
          <StatusBreakdown title="Orders" items={data.orders} />
          <StatusBreakdown title="Listings" items={data.listings} />
          <StatusBreakdown title="Student verification submissions" items={data.verifications} />
          <StatusBreakdown title="Student promotions" items={data.promotions} />
          <StatusBreakdown title="Business advertisements" items={data.advertisements} />
        </div>
      </>}
    </>}
  </main>
}
