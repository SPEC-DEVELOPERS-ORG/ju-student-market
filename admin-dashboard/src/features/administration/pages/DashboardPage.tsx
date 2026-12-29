import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, ChevronRight, Megaphone, ShieldAlert, ShoppingCart, Store, Tag, UsersRound } from 'lucide-react'
import { fetchDashboard } from '../api'
import { AccessMessage, AuditTable, DataState, MetricCard, PageHeader, RangeControls, RevenueOverview, SampleNotice, ViewAuditLink } from '../components'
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
            ['Verified students', data.metrics.verifiedStudents, '/students', UsersRound],
            ['Published listings', data.metrics.publishedListings, '/products', Tag],
            ['Active orders', data.metrics.activeOrders, '/orders', ShoppingCart],
            ['Open disputes', data.metrics.openDisputes, '/disputes', ShieldAlert],
          ] as const).map(([label, count, to, icon]) => <MetricCard key={label} label={label} value={count} to={to} icon={icon} />)}
        </section>
        <div className={styles.overviewGrid}>
          <RevenueOverview revenue={data.revenue} range={data.range} />
          <section className={styles.panel}>
            <div className={styles.panelHeader}><h2>Moderation queues</h2></div>
            <div className={styles.queueList}>
              {([
                ['Pending student verifications', data.queues.pendingStudentVerifications, '/verifications', BadgeCheck],
                ['Business applications', data.queues.pendingBusinessApplications, '/businesses', Store],
                ['Promotion approvals', data.queues.pendingPromotions, '/promotions', Megaphone],
                ['Ad approvals', data.queues.pendingAdvertisements, '/advertisements', Tag],
              ] as const).map(([label, count, to, Icon]) => <Link key={label} to={to}>
                <span className={styles.queueIcon}><Icon size={20} strokeWidth={1.8} aria-hidden="true" /></span>
                <span className={styles.queueLabel}>{label}</span>
                <strong>{formatCount(count)}</strong><ChevronRight size={17} strokeWidth={1.8} aria-hidden="true" />
              </Link>)}
            </div>
          </section>
        </div>
        <section className={styles.panel}>
          <div className={styles.panelHeader}><h2>Recent activity</h2><ViewAuditLink /></div>
          <AuditTable items={data.recentActivity} />
        </section>
      </>}
    </>}
  </main>
}
