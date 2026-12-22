import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import type { AuditEntry, DateRange, RevenueTotal, StatusCount } from './types'
import { formatCount, formatDate, formatMoney, formatRange, humanize, recentRange } from './format'
import { useAdministrationAccess } from './useAdministration'
import styles from './Administration.module.css'

const primaryLinks = [
  ['/', 'Dashboard'], ['/students', 'Students'], ['/products', 'Listings'],
  ['/orders', 'Orders'], ['/payments', 'Payments'], ['/disputes', 'Disputes'],
  ['/promotions', 'Promotions'], ['/businesses', 'Businesses'],
]
const adminLinks = [['/reports', 'Reports'], ['/audit-logs', 'Audit logs'], ['/settings', 'Settings']]

export function AdminShell({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState(false)
  const access = useAdministrationAccess()
  const navLinks = (links: string[][]) => links.map(([to, label]) => (
    <NavLink key={to} to={to} end={to === '/'} onClick={() => setExpanded(false)}
      className={({ isActive }) => isActive ? styles.activeNav : styles.navLink}>
      {label}
    </NavLink>
  ))

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brandRow}>
          <Link to="/" className={styles.brand}>JU Student Market<span>Administration</span></Link>
          <button className={styles.menuToggle} type="button" aria-expanded={expanded} aria-controls="admin-navigation"
            onClick={() => setExpanded(value => !value)}>
            {expanded ? 'Close menu' : 'Menu'}
          </button>
        </div>
        <nav id="admin-navigation" aria-label="Administration navigation" className={expanded ? styles.navOpen : styles.navigation}>
          {navLinks(primaryLinks)}
          <div className={styles.divider} />
          {navLinks(adminLinks)}
          {access.mode !== 'live' && <Link className={styles.signInLink} to="/login" onClick={() => setExpanded(false)}>Sign in</Link>}
        </nav>
      </aside>
      <div className={styles.mainContent}>
        {children}
      </div>
    </div>
  )
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return <header className={styles.pageHeader}><h1>{title}</h1>{children}</header>
}

export function AccessMessage() {
  return <section className={styles.panel}><h2>Administrator access required</h2>
    <p className={styles.muted}>Sign in with a Super Administrator account to view this page.</p>
    <Link to="/login" className={styles.primaryButton}>Sign in</Link>
  </section>
}

export function SampleNotice() {
  return <p className={styles.sampleNotice} role="status">Sample data · Development preview</p>
}

export function DataState({ loading, error, retry }: { loading: boolean; error: string | null; retry: () => void }) {
  if (loading) return <section className={styles.panel} role="status"><p>Loading…</p></section>
  if (error) return <section className={styles.panel} role="alert"><p>{error}</p>
    <button type="button" className={styles.secondaryButton} onClick={retry}>Try again</button>
  </section>
  return null
}

export function RangeControls({ range, onChange, onRefresh, loading = false }: {
  range: DateRange
  onChange: (range: DateRange) => void
  onRefresh: () => void
  loading?: boolean
}) {
  const [preset, setPreset] = useState('30')
  const [custom, setCustom] = useState(range)
  function changePreset(value: string) {
    setPreset(value)
    if (value === 'custom') {
      setCustom(range)
    } else {
      const next = recentRange(Number(value))
      setCustom(next)
      onChange(next)
    }
  }
  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onChange(custom)
  }

  return <div className={styles.rangeControls}>
    <select aria-label="Report date range" value={preset} onChange={event => changePreset(event.target.value)} className={styles.rangeSelect}>
      <option value="7">Last 7 days</option>
      <option value="30">Last 30 days</option>
      <option value="90">Last 90 days</option>
      <option value="custom">Custom range</option>
    </select>
    {preset === 'custom' && <form className={styles.dateForm} onSubmit={apply}>
      <label>From<input type="date" value={custom.from} max={custom.to} required onChange={event => setCustom({ ...custom, from: event.target.value })} /></label>
      <label>To<input type="date" value={custom.to} min={custom.from} required onChange={event => setCustom({ ...custom, to: event.target.value })} /></label>
      <button className={styles.secondaryButton} type="submit">Apply</button>
    </form>}
    <button className={styles.primaryButton} onClick={onRefresh} type="button" disabled={loading}>
      {loading ? 'Refreshing…' : 'Refresh'}
    </button>
  </div>
}

export function RevenueOverview({ revenue, range, showRefunds = false }: {
  revenue: RevenueTotal[]; range: DateRange; showRefunds?: boolean
}) {
  return <section className={styles.panel}>
    <div className={styles.panelHeader}><h2>Revenue overview</h2><span className={styles.mutedSmall}>{formatRange(range)}</span></div>
    {revenue.map(row => <div key={row.currency} className={styles.revenueGroup}>
      <div className={styles.highlightRow}><span>Total platform revenue</span><strong>{formatMoney(row.platformRevenueMinor, row.currency)}</strong></div>
      <dl className={styles.valueList}>
        <div><dt>Recorded commission</dt><dd>{formatMoney(row.commissionMinor, row.currency)}</dd></div>
        <div><dt>Student promotions</dt><dd>{formatMoney(row.promotionMinor, row.currency)}</dd></div>
        <div><dt>Business advertising</dt><dd>{formatMoney(row.advertisementMinor, row.currency)}</dd></div>
      </dl>
      <div className={styles.grossRow}><span>Gross sales</span><strong>{formatMoney(row.grossSalesMinor, row.currency)}</strong></div>
      {showRefunds && <dl className={styles.valueList}><div><dt>Confirmed refunds</dt><dd>{formatMoney(row.refundsMinor, row.currency)}</dd></div></dl>}
    </div>)}
    <p className={styles.mutedSmall}>Recorded commissions and successful campaign payments. Gross sales are shown separately, before refunds.</p>
  </section>
}

export function AuditTable({ items }: { items: AuditEntry[] }) {
  if (!items.length) return <p className={styles.empty}>No audit events match this date range and filters.</p>
  return <div className={styles.tableScroll} tabIndex={0} role="region" aria-label="Audit events">
    <table className={styles.table}>
      <thead><tr><th scope="col">Timestamp (UTC)</th><th scope="col">Action</th><th scope="col">Target</th><th scope="col">Actor</th></tr></thead>
      <tbody>{items.map(item => <tr key={item.id}>
        <td className={styles.timestamp}>{formatDate(item.createdAt)}</td>
        <td>{humanize(item.action)}</td>
        <td><span>{humanize(item.targetType)}</span><span className={styles.targetId}>{item.targetId}</span></td>
        <td>{item.actor?.name ?? 'System'}</td>
      </tr>)}</tbody>
    </table>
  </div>
}

export function StatusBreakdown({ title, items }: { title: string; items: StatusCount[] }) {
  const total = items.reduce((sum, item) => sum + item.count, 0)
  return <section className={styles.panel}>
    <div className={styles.panelHeader}><h2>{title}</h2><span className={styles.mutedSmall}>{formatCount(total)} total</span></div>
    {!items.length ? <p className={styles.empty}>No records in this period.</p>
      : <ul className={styles.breakdown}>{items.map(item => (
        <li key={item.status}><div><span>{humanize(item.status)}</span><span>{formatCount(item.count)}</span></div>
          <progress aria-label={humanize(item.status)} value={item.count} max={total || 1} />
        </li>
      ))}</ul>}
  </section>
}
