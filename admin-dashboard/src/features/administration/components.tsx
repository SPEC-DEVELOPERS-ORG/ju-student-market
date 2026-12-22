import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  ArrowRight, BarChart3, ChevronDown, FileText, Info, LayoutDashboard, LogIn,
  Megaphone, Menu, RefreshCw, Settings, ShieldCheck, ShoppingCart, Store,
  Tag, UsersRound, WalletCards, X,
  type LucideIcon,
} from 'lucide-react'
import type { AuditEntry, DateRange, RevenueTotal, StatusCount } from './types'
import { formatCount, formatDate, formatMoney, formatRange, humanize, recentRange } from './format'
import { useAdministrationAccess } from './useAdministration'
import styles from './Administration.module.css'

const primaryLinks: [string, string, LucideIcon][] = [
  ['/', 'Dashboard', LayoutDashboard], ['/students', 'Students', UsersRound], ['/products', 'Listings', Tag],
  ['/orders', 'Orders', ShoppingCart], ['/payments', 'Payments', WalletCards], ['/disputes', 'Disputes', ShieldCheck],
  ['/promotions', 'Promotions', Megaphone], ['/businesses', 'Businesses', Store],
]
const adminLinks: [string, string, LucideIcon][] = [
  ['/reports', 'Reports', BarChart3], ['/audit-logs', 'Audit logs', FileText], ['/settings', 'Settings', Settings],
]

export function AdminShell({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState(false)
  const access = useAdministrationAccess()
  const navLinks = (links: [string, string, LucideIcon][]) => links.map(([to, label, Icon]) => (
    <NavLink key={to} to={to} end={to === '/'} onClick={() => setExpanded(false)}
      className={({ isActive }) => isActive ? styles.activeNav : styles.navLink}>
      <Icon size={19} strokeWidth={1.7} aria-hidden="true" /><span>{label}</span>
    </NavLink>
  ))

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brandRow}>
          <Link to="/" className={styles.brand}>JU Student Market<span>Administration</span></Link>
          <button className={styles.menuToggle} type="button" aria-expanded={expanded} aria-controls="admin-navigation"
            onClick={() => setExpanded(value => !value)}>
            {expanded ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            {expanded ? 'Close menu' : 'Menu'}
          </button>
        </div>
        <nav id="admin-navigation" aria-label="Administration navigation" className={expanded ? styles.navOpen : styles.navigation}>
          {navLinks(primaryLinks)}
          <div className={styles.divider} />
          {navLinks(adminLinks)}
          {access.mode !== 'live' && <Link className={styles.signInLink} to="/login" onClick={() => setExpanded(false)}>
            <LogIn size={19} strokeWidth={1.7} aria-hidden="true" /><span>Sign in</span>
          </Link>}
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
  return <div className={styles.sampleNotice} role="status">
    <Info size={20} strokeWidth={1.8} aria-hidden="true" />
    <div><strong>Development sample data</strong><span>Illustrative records for design and testing.</span></div>
  </div>
}

export function DataState({ loading, error, retry }: { loading: boolean; error: string | null; retry: () => void }) {
  if (loading) return <section className={styles.panel} role="status"><p>Loading…</p></section>
  if (error) return <section className={styles.panel} role="alert"><p>{error}</p>
    <button type="button" className={styles.secondaryButton} onClick={retry}>Try again</button>
  </section>
  return null
}

export function RefreshButton({ onRefresh, loading = false }: { onRefresh: () => void; loading?: boolean }) {
  return <button className={styles.refreshButton} onClick={onRefresh} type="button" disabled={loading}>
    <RefreshCw size={17} strokeWidth={1.8} aria-hidden="true" />
    {loading ? 'Refreshing…' : 'Refresh'}
  </button>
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
    <div className={styles.selectWrap}>
      <select aria-label="Report date range" value={preset} onChange={event => changePreset(event.target.value)} className={styles.rangeSelect}>
        <option value="7">Last 7 days</option>
        <option value="30">Last 30 days</option>
        <option value="90">Last 90 days</option>
        <option value="custom">Custom range</option>
      </select>
      <ChevronDown size={17} strokeWidth={1.7} aria-hidden="true" />
    </div>
    {preset === 'custom' && <form className={styles.dateForm} onSubmit={apply}>
      <label>From<input type="date" value={custom.from} max={custom.to} required onChange={event => setCustom({ ...custom, from: event.target.value })} /></label>
      <label>To<input type="date" value={custom.to} min={custom.from} required onChange={event => setCustom({ ...custom, to: event.target.value })} /></label>
      <button className={styles.secondaryButton} type="submit">Apply</button>
    </form>}
    <RefreshButton onRefresh={onRefresh} loading={loading} />
  </div>
}

export function RevenueOverview({ revenue, range, showRefunds = false }: {
  revenue: RevenueTotal[]; range: DateRange; showRefunds?: boolean
}) {
  return <section className={styles.panel}>
    <div className={styles.panelHeader}><h2>Revenue overview</h2></div>
    {revenue.map(row => {
      const total = BigInt(row.platformRevenueMinor)
      const streams = [
        { label: 'Recorded commission', minor: row.commissionMinor, color: styles.commission },
        { label: 'Student promotions', minor: row.promotionMinor, color: styles.promotion },
        { label: 'Business advertising', minor: row.advertisementMinor, color: styles.advertisement },
      ].map(stream => ({ ...stream, share: total > 0n ? Number(BigInt(stream.minor) * 10000n / total) / 100 : 0 }))

      return <div key={row.currency} className={styles.revenueGroup}>
        <div className={styles.revenueHeadline}>
          <span>Total platform revenue</span>
          <strong>{formatMoney(row.platformRevenueMinor, row.currency)}</strong>
          <span className={styles.mutedSmall}>{formatRange(range)}</span>
        </div>
        <h3 className={styles.revenueSubheading}>Revenue composition</h3>
        {total > 0n
          ? <div className={styles.revenueBar} aria-hidden="true">
            {streams.filter(stream => BigInt(stream.minor) > 0n).map(stream => (
              <span key={stream.label} className={stream.color} style={{ flexGrow: Math.max(0.01, stream.share) }} />
            ))}
          </div>
          : <div className={styles.emptyBar}>No recorded revenue in this period</div>}
        <dl className={styles.revenueLegend}>
          {streams.map(stream => <div key={stream.label}>
            <dt><span className={`${styles.legendDot} ${stream.color}`} aria-hidden="true" />{stream.label}</dt>
            <dd>{formatMoney(stream.minor, row.currency)} <span className={styles.mutedSmall}>({stream.share.toFixed(1)}%)</span></dd>
          </div>)}
        </dl>
        <div className={styles.grossRow}>
          <span>Gross sales <Info size={15} strokeWidth={1.8} aria-hidden="true" /></span>
          <strong>{formatMoney(row.grossSalesMinor, row.currency)}</strong>
        </div>
        {showRefunds && <dl className={styles.valueList}><div><dt>Confirmed refunds</dt><dd>{formatMoney(row.refundsMinor, row.currency)}</dd></div></dl>}
      </div>
    })}
    <p className={styles.revenueFootnote}>Recorded commissions and successful campaign payments. Gross sales are before refunds.</p>
  </section>
}

export function MetricCard({ label, value, to, icon: Icon }: { label: string; value: number; to: string; icon: LucideIcon }) {
  return <Link to={to} className={styles.metricCard}>
    <span className={styles.metricIcon}><Icon size={24} strokeWidth={1.8} aria-hidden="true" /></span>
    <span className={styles.metricCopy}>
      <span>{label}</span>
      <strong>{formatCount(value)}</strong>
      <small>Current total</small>
    </span>
    <ArrowRight className={styles.metricArrow} size={17} strokeWidth={1.8} aria-hidden="true" />
  </Link>
}

export function ViewAuditLink() {
  return <Link className={styles.inlineLink} to="/audit-logs">View audit logs <ArrowRight size={17} strokeWidth={1.8} aria-hidden="true" /></Link>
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
