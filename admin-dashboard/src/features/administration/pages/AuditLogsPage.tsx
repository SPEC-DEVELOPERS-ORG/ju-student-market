import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { fetchAuditLogs } from '../api'
import { AccessMessage, AuditTable, DataState, PageHeader, RangeControls, SampleNotice } from '../components'
import { formatCount, recentRange } from '../format'
import { sampleAuditLogs } from '../sampleData'
import type { AuditFilters, DateRange } from '../types'
import { useAdministrationAccess, useAdministrationQuery } from '../useAdministration'
import styles from '../Administration.module.css'

export function AuditLogsPage() {
  const { mode, token } = useAdministrationAccess()
  const [filters, setFilters] = useState<AuditFilters>(() => ({ ...recentRange(), q: '', action: '', targetType: '', page: 1, limit: 20 }))
  const [search, setSearch] = useState({ q: '', action: '', targetType: '' })
  const load = useCallback((signal: AbortSignal) => mode === 'sample'
    ? Promise.resolve(sampleAuditLogs(filters)) : fetchAuditLogs(filters, token, signal), [mode, filters, token])
  const { data, loading, error, refresh } = useAdministrationQuery(load, mode !== 'blocked')
  const setRange = (range: DateRange) => setFilters(value => ({ ...value, ...range, page: 1 }))
  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFilters(value => ({ ...value, ...search, page: 1 }))
  }
  function clearFilters() {
    const empty = { q: '', action: '', targetType: '' }
    setSearch(empty)
    setFilters(value => ({ ...value, ...empty, page: 1 }))
  }

  return <main className={styles.page}>
    <PageHeader title="Audit logs">
      {mode !== 'blocked' && <RangeControls range={filters} onChange={setRange} onRefresh={refresh} loading={loading} />}
    </PageHeader>
    {mode === 'blocked' ? <AccessMessage /> : <>
      {mode === 'sample' && <SampleNotice />}
      <section className={styles.panel}>
        <form className={styles.filterForm} onSubmit={applyFilters}>
          <label>Search<input type="search" placeholder="Actor, action or target" value={search.q} maxLength={120} onChange={event => setSearch({ ...search, q: event.target.value })} /></label>
          <label>Action<input placeholder="e.g. APPROVED" value={search.action} maxLength={80} onChange={event => setSearch({ ...search, action: event.target.value })} /></label>
          <label>Target type<input placeholder="e.g. student" value={search.targetType} maxLength={80} onChange={event => setSearch({ ...search, targetType: event.target.value })} /></label>
          <button type="submit" className={styles.primaryButton}>Apply filters</button>
          <button type="button" className={styles.secondaryButton} onClick={clearFilters}>Clear</button>
        </form>
        <DataState loading={loading} error={error} retry={refresh} />
        {data && <>
          <div className={styles.panelHeader}><h2>Activity records</h2><span className={styles.mutedSmall}>{formatCount(data.total)} {data.total === 1 ? 'event' : 'events'}</span></div>
          <AuditTable items={data.items} />
          <div className={styles.pagination}>
            <span className={styles.mutedSmall}>Page {data.page} of {Math.max(1, Math.ceil(data.total / data.limit))}</span>
            <div>
              <button className={styles.secondaryButton} type="button" disabled={data.page <= 1} onClick={() => setFilters(value => ({ ...value, page: value.page - 1 }))}>Previous</button>
              <button className={styles.secondaryButton} type="button" disabled={data.page * data.limit >= data.total} onClick={() => setFilters(value => ({ ...value, page: value.page + 1 }))}>Next</button>
            </div>
          </div>
        </>}
      </section>
    </>}
  </main>
}
