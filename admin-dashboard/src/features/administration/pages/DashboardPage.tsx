import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchDashboard } from '../api'
import { AccessMessage, AuditTable, DataState, PageHeader, RangeControls, RevenueOverview, SampleNotice } from '../components'
import { formatCount, recentRange } from '../format'
import { sampleDashboard } from '../sampleData'
import { useAdministrationAccess, useAdministrationQuery } from '../useAdministration'
import styles from '../Administration.module.css'

export function DashboardPage() {
  const { mode, token } = useAdministrationAccess()
  const [range, setRange] = useState(() => recentRange())
  const load = useCallback((signal: AbortSignal) => mode === 'sample'
    ? Promise.resolve(sampleDashboard(range)) : fetchDashboard(range, token, signal), [mode, range, token])
  const { data, loading, error, refresh } = useAdministrationQuery(load, mode !== 'blocked')

  return <main className={styles.page}>
    <PageHeader title="Overview">
      {mode !== 'blocked' && <RangeControls range={range} onChange={setRange} onRefresh={refresh} loading={loading} />}
    </PageHeader>
    {mode === 'blocked' ? <AccessMessage /> : <>
      {mode === 'sample' && <SampleNotice />}
      <DataState loading={loading} error={error} retry={refresh} />
      {data && <>
        <section className={styles.metrics} aria-label="Current marketplace metrics">
          {([
            ['Verified students', data.metrics.verifiedStudents, '/students'],
            ['Published listings', data.metrics.publishedListings, '/products'],
            ['Active orders', data.metrics.activeOrders, '/orders'],
            ['Open disputes', data.metrics.openDisputes, '/disputes'],
          ] as const).map(([label, count, to]) => <Link key={label} to={to} className={styles.metricCard}>
            <span>{label}</span><strong>{formatCount(count)}</strong><small>Current total</small>
          </Link>)}
        </section>
        <div className={styles.overviewGrid}>
          <RevenueOverview revenue={data.revenue} range={data.range} />
          <section className={styles.panel}>
            <div className={styles.panelHeader}><h2>Moderation queues</h2></div>
            <div className={styles.queueList}>
              {([
                ['Pending student verifications', data.queues.pendingStudentVerifications, '/verifications'],
                ['Business applications', data.queues.pendingBusinessApplications, '/businesses'],
                ['Promotion approvals', data.queues.pendingPromotions, '/promotions'],
                ['Ad approvals', data.queues.pendingAdvertisements, '/advertisements'],
              ] as const).map(([label, count, to]) => <Link key={label} to={to}>
                <span>{label}</span><strong>{formatCount(count)}</strong>
              </Link>)}
            </div>
          </section>
        </div>
        <section className={styles.panel}>
          <div className={styles.panelHeader}><h2>Recent activity</h2><Link to="/audit-logs">View audit logs</Link></div>
          <AuditTable items={data.recentActivity} />
        </section>
      </>}
    </>}
  </main>
}
