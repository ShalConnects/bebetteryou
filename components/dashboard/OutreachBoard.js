'use client'

import { useCallback, useEffect, useState } from 'react'
import { DashError } from '@/components/dashboard/ui'
import { toast } from '@/components/dashboard/toast'
import ContactsTab from '@/components/dashboard/outreach/ContactsTab'
import OverviewTab from '@/components/dashboard/outreach/OverviewTab'
import SendsTab from '@/components/dashboard/outreach/SendsTab'
import ToolsTab from '@/components/dashboard/outreach/ToolsTab'
import { percent } from '@/components/dashboard/outreach/parts'

export default function OutreachBoard({ initialStatus, initialPreview }) {
  const [tab, setTab] = useState('overview')
  const [status, setStatus] = useState(initialStatus)
  const ofSent = (n) => (status?.sentTotal ? `${percent((n || 0) / status.sentTotal)} of sent` : null)
  const [preview, setPreview] = useState(initialPreview)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [csv, setCsv] = useState('')
  const [fileName, setFileName] = useState('')
  const [confirmedOptIn, setConfirmedOptIn] = useState(false)
  const [importMode, setImportMode] = useState('merge')
  const [unsubEmail, setUnsubEmail] = useState('')

  const [contacts, setContacts] = useState([])
  const [contactTotal, setContactTotal] = useState(0)
  const [contactPage, setContactPage] = useState(1)
  const [contactFilter, setContactFilter] = useState('all')
  const [contactQuery, setContactQuery] = useState('')
  const [contactSearch, setContactSearch] = useState('')
  const [contactsLoading, setContactsLoading] = useState(false)
  const [addName, setAddName] = useState('')
  const [addEmail, setAddEmail] = useState('')
  const [editingEmail, setEditingEmail] = useState('')
  const [editName, setEditName] = useState('')
  const [editEmail, setEditEmail] = useState('')
  const [sendProgress, setSendProgress] = useState(initialStatus?.sendProgress || null)

  const pageSize = 50
  const contactPages = Math.max(1, Math.ceil(contactTotal / pageSize) || 1)

  const load = useCallback(async () => {
    const [sRes, pRes] = await Promise.all([
      fetch('/api/outreach', { credentials: 'same-origin' }),
      fetch('/api/outreach?view=preview', { credentials: 'same-origin' }),
    ])
    const sData = await sRes.json()
    const pData = await pRes.json()
    if (!sRes.ok) throw new Error(sData.error || 'Failed to load status')
    if (!pRes.ok) throw new Error(pData.error || 'Failed to load preview')
    setStatus(sData)
    setPreview(pData)
    if (sData.sendProgress) setSendProgress(sData.sendProgress)
  }, [])

  const pollSendProgress = useCallback(async () => {
    try {
      const res = await fetch('/api/outreach?view=send-progress', { credentials: 'same-origin' })
      const data = await res.json()
      if (res.ok) setSendProgress(data)
      return data
    } catch {
      return null
    }
  }, [])

  const loadContacts = useCallback(async () => {
    setContactsLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        view: 'contacts',
        filter: contactFilter,
        page: String(contactPage),
        pageSize: String(pageSize),
      })
      if (contactSearch.trim()) params.set('q', contactSearch.trim())
      const res = await fetch(`/api/outreach?${params}`, { credentials: 'same-origin' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load contacts')
      setContacts(data.contacts || [])
      setContactTotal(data.total || 0)
    } catch (err) {
      setError(err.message || 'Failed to load contacts')
    } finally {
      setContactsLoading(false)
    }
  }, [contactFilter, contactPage, contactSearch])

  useEffect(() => {
    setStatus(initialStatus)
    setPreview(initialPreview)
    if (initialStatus?.sendProgress) setSendProgress(initialStatus.sendProgress)
  }, [initialStatus, initialPreview])

  useEffect(() => {
    if (tab !== 'contacts') return
    loadContacts()
  }, [tab, loadContacts])

  useEffect(() => {
    if (busy !== 'send' && !sendProgress?.active) return undefined
    const id = setInterval(() => {
      pollSendProgress()
    }, 800)
    pollSendProgress()
    return () => clearInterval(id)
  }, [busy, sendProgress?.active, pollSendProgress])

  async function run(action, body = {}, { reloadContacts = false } = {}) {
    setBusy(action)
    setError('')
    toast('')
    if (action === 'send') {
      setSendProgress({
        active: true,
        phase: 'preparing',
        total: status?.roomToday || 0,
        done: 0,
        failed: 0,
        percent: 0,
        etaSeconds: estimateSendSeconds(status?.roomToday || 0),
        currentEmail: '',
      })
    }
    try {
      const res = await fetch('/api/outreach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ action, ...body }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Request failed')
      if (action === 'self') toast(`Self-test sent${data.id ? ` (${data.id})` : ''}`)
      if (action === 'send') {
        const secs = data.durationMs ? Math.round(data.durationMs / 1000) : null
        toast(
          data.paused
            ? 'Paused: bounce rate too high — nothing sent.'
            : data.waitingUntil
            ? `Nothing sent: sending starts on ${data.waitingUntil}.`
            : `Finished: sent ${data.sent} of ${data.attempted}` +
            (data.failures?.length ? ` · stopped after ${data.failures.length} failure(s)` : '') +
            (secs != null ? ` · ${formatDuration(secs)}` : '')
        )
        if (data.progress) setSendProgress(data.progress)
        else await pollSendProgress()
      }
      if (action === 'import') {
        toast(
          `${data.mode === 'replace' ? 'Replaced' : 'Merged'} ${data.upserted ?? data.total} · invalid ${data.invalidCount} · dupes ${data.duplicateCount}`
        )
        setCsv('')
        setFileName('')
        setConfirmedOptIn(false)
      }
      if (action === 'try') toast(`Test sent to ${data.to}${data.personal ? '' : ' (plain version: the site could not be read)'}`)
      if (action === 'scan') toast('Website check started. It runs in the background; refresh in a few minutes to see progress.')
      if (action === 'resume') toast('Sending resumed: the daily run sends again.')
      if (action === 'clean') {
        const parts = Object.entries(data.byReason)
          .filter(([, n]) => n)
          .map(([reason, n]) => `${n.toLocaleString()} ${reason.replace(/-/g, ' ')}`)
        toast(
          `Pre-clean: kept ${data.kept.toLocaleString()} of ${data.checked.toLocaleString()} · fixed ${data.fixed} typo domains · deleted ${data.deleted} throwaway · skipped ${parts.join(', ') || 'none'}`
        )
      }
      if (action === 'unsubscribe') {
        toast(data.added ? `Unsubscribed ${data.email}` : `Already stopped: ${data.email}`)
        setUnsubEmail('')
      }
      if (action === 'contact-add') {
        toast(`Added ${data.contact?.email}`)
        setAddName('')
        setAddEmail('')
      }
      if (action === 'contact-update') toast(`Updated ${data.contact?.email}`)
      if (action === 'contact-delete') toast(`Deleted ${data.email}`)
      if (action === 'contact-clear-sent') {
        toast(data.cleared ? `Cleared sent for ${data.email}` : `No send record for ${data.email}`)
      }
      if (action === 'contact-resubscribe') {
        toast(data.restored ? `Resubscribed ${data.email}` : `${data.email} was not stopped`)
      }
      if (data.status) setStatus(data.status)
      else await load()
      if (reloadContacts || tab === 'contacts') await loadContacts()
      return data
    } catch (err) {
      setError(err.message || 'Request failed')
      return null
    } finally {
      setBusy('')
    }
  }

  async function onFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setCsv(await file.text())
    setFileName(file.name)
  }

  function startEdit(row) {
    setEditingEmail(row.email)
    setEditName(row.name || '')
    setEditEmail(row.email)
  }

  function cancelEdit() {
    setEditingEmail('')
    setEditName('')
    setEditEmail('')
  }

  async function saveEdit() {
    const data = await run(
      'contact-update',
      {
        email: editingEmail,
        name: editName,
        newEmail: editEmail.trim() !== editingEmail ? editEmail.trim() : undefined,
      },
      { reloadContacts: true }
    )
    if (data) cancelEdit()
  }

  const tabs = [
    ['overview', 'Overview'],
    ['contacts', 'Contacts'],
    ['tools', 'Tools'],
    ['sends', 'Sends'],
  ]

  return (
    <div className="space-y-4">
      <nav aria-label="Outreach sections" className="flex gap-1 overflow-x-auto rounded-lg border border-border bg-muted/30 p-1">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              tab === id ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      <DashError>{error}</DashError>

      {tab === 'overview' && status ? <OverviewTab ofSent={ofSent} preview={preview} run={run} status={status} /> : null}

      {tab === 'contacts' ? <ContactsTab addEmail={addEmail} addName={addName} busy={busy} cancelEdit={cancelEdit} contactFilter={contactFilter} contactPage={contactPage} contactPages={contactPages} contactQuery={contactQuery} contactTotal={contactTotal} contacts={contacts} contactsLoading={contactsLoading} editEmail={editEmail} editName={editName} editingEmail={editingEmail} loadContacts={loadContacts} run={run} saveEdit={saveEdit} setAddEmail={setAddEmail} setAddName={setAddName} setContactFilter={setContactFilter} setContactPage={setContactPage} setContactQuery={setContactQuery} setContactSearch={setContactSearch} setEditEmail={setEditEmail} setEditName={setEditName} startEdit={startEdit} status={status} /> : null}


      {tab === 'tools' ? <ToolsTab busy={busy} confirmedOptIn={confirmedOptIn} contacts={contacts} csv={csv} error={error} fileName={fileName} importMode={importMode} load={load} onFile={onFile} run={run} sendProgress={sendProgress} setConfirmedOptIn={setConfirmedOptIn} setCsv={setCsv} setError={setError} setImportMode={setImportMode} setUnsubEmail={setUnsubEmail} status={status} unsubEmail={unsubEmail} /> : null}

      {tab === 'sends' ? <SendsTab status={status} /> : null}
    </div>
  )
}
