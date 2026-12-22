import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../../../shared/http'
import { fetchSettings, saveSettings } from '../api'
import { AccessMessage, DataState, PageHeader, SampleNotice } from '../components'
import { formatDate } from '../format'
import { sampleSettings } from '../sampleData'
import type { PlatformSettings, SettingsData } from '../types'
import { useAdministrationAccess, useAdministrationQuery } from '../useAdministration'
import styles from '../Administration.module.css'

function SettingsForm({ initial, mode, token }: { initial: SettingsData; mode: 'live' | 'sample'; token: string }) {
  const [saved, setSaved] = useState(initial)
  const [values, setValues] = useState(initial.values)
  const [saving, setSaving] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null)
  const changed = values.platformName !== saved.values.platformName || values.supportEmail !== saved.values.supportEmail ||
    values.supportNotice !== saved.values.supportNotice

  function edit(key: keyof PlatformSettings, value: string) {
    setValues(previous => ({ ...previous, [key]: value }))
    setFieldErrors(previous => ({ ...previous, [key]: '' }))
    setFeedback(null)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || !changed) return
    if (values.platformName.trim().length < 2) {
      setFieldErrors({ platformName: 'Enter a name between 2 and 80 characters.' })
      return
    }
    setSaving(true)
    setFieldErrors({})
    setFeedback(null)
    const update: Partial<PlatformSettings> = {}
    for (const key of ['platformName', 'supportEmail', 'supportNotice'] as const) {
      if (values[key] !== saved.values[key]) update[key] = values[key].trim()
    }
    try {
      const result = mode === 'sample' ? { values: { ...saved.values, ...update }, updatedAt: null }
        : await saveSettings(update, token)
      setSaved(result)
      setValues(result.values)
      setFeedback({ message: mode === 'sample' ? 'Sample settings updated for this preview.' : 'Platform settings saved.', error: false })
    } catch (error) {
      if (error instanceof ApiError) setFieldErrors(error.details.fields ?? {})
      setFeedback({ message: error instanceof Error ? error.message : 'Unable to save settings.', error: true })
    } finally {
      setSaving(false)
    }
  }

  return <section className={styles.panel}>
    <div className={styles.panelHeader}><h2>General settings</h2>
      {saved.updatedAt && <span className={styles.mutedSmall}>Updated {formatDate(saved.updatedAt)}</span>}</div>
    <form className={styles.settingsForm} onSubmit={submit}>
      <label htmlFor="platformName">Platform name</label>
      <input id="platformName" required minLength={2} maxLength={80} value={values.platformName} disabled={saving}
        aria-invalid={Boolean(fieldErrors.platformName)} aria-describedby={fieldErrors.platformName ? 'platformName-error' : undefined}
        onChange={event => edit('platformName', event.target.value)} />
      {fieldErrors.platformName && <p id="platformName-error" className={styles.fieldError}>{fieldErrors.platformName}</p>}
      <label htmlFor="supportEmail">Support email</label>
      <input id="supportEmail" type="email" maxLength={254} placeholder="support@example.com" value={values.supportEmail} disabled={saving}
        aria-invalid={Boolean(fieldErrors.supportEmail)} aria-describedby={fieldErrors.supportEmail ? 'supportEmail-error' : undefined}
        onChange={event => edit('supportEmail', event.target.value)} />
      {fieldErrors.supportEmail && <p id="supportEmail-error" className={styles.fieldError}>{fieldErrors.supportEmail}</p>}
      <label htmlFor="supportNotice">Support notice</label>
      <textarea id="supportNotice" rows={5} maxLength={500} value={values.supportNotice} disabled={saving}
        aria-invalid={Boolean(fieldErrors.supportNotice)} aria-describedby={fieldErrors.supportNotice ? 'supportNotice-count supportNotice-error' : 'supportNotice-count'}
        onChange={event => edit('supportNotice', event.target.value)} />
      <span id="supportNotice-count" className={styles.mutedSmall}>{values.supportNotice.length}/500 characters</span>
      {fieldErrors.supportNotice && <p id="supportNotice-error" className={styles.fieldError}>{fieldErrors.supportNotice}</p>}
      {feedback && <p className={feedback.error ? styles.fieldError : styles.saveFeedback} role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p>}
      <div className={styles.formActions}>
        <button type="button" className={styles.secondaryButton} disabled={!changed || saving} onClick={() => {
          setValues(saved.values); setFeedback(null); setFieldErrors({})
        }}>Discard changes</button>
        <button type="submit" className={styles.primaryButton} disabled={!changed || saving}>
          {saving ? 'Saving…' : mode === 'sample' ? 'Save preview' : 'Save changes'}
        </button>
      </div>
    </form>
  </section>
}

export function SettingsPage() {
  const { mode, token } = useAdministrationAccess()
  const load = useCallback((signal: AbortSignal) => mode === 'sample'
    ? Promise.resolve(sampleSettings) : fetchSettings(token, signal), [mode, token])
  const { data, error, loading, refresh } = useAdministrationQuery(load, mode !== 'blocked')
  return <main className={styles.page}>
    <PageHeader title="Platform settings">
      {mode !== 'blocked' && <button className={styles.secondaryButton} type="button" onClick={refresh} disabled={loading}>Refresh</button>}
    </PageHeader>
    {mode === 'blocked' ? <AccessMessage /> : <>
      {mode === 'sample' && <SampleNotice />}
      <p className={styles.muted}>Manage platform identity and support details. Live changes are recorded in the audit log.</p>
      <DataState loading={loading} error={error} retry={refresh} />
      {data && <SettingsForm initial={data} mode={mode} token={token} />}
    </>}
  </main>
}
