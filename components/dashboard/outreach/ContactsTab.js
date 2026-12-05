import { DashPanel } from '@/components/dashboard/ui'
import { CONTACT_FILTERS, StatusPill } from '@/components/dashboard/outreach/parts'

export default function ContactsTab({ addEmail, addName, busy, cancelEdit, contactFilter, contactPage, contactPages, contactQuery, contactTotal, contacts, contactsLoading, editEmail, editName, editingEmail, loadContacts, run, saveEdit, setAddEmail, setAddName, setContactFilter, setContactPage, setContactQuery, setContactSearch, setEditEmail, setEditName, startEdit, status }) {
  return (
        <>
          <DashPanel
            title="Contacts"
            description="Search, filter, add, edit, or delete. Sent/unsub history is kept when you delete a contact so we don’t re-mail stopped addresses."
          >
            <div className="flex flex-wrap items-end gap-2">
              <label className="min-w-[200px] flex-1 text-sm">
                <span className="mb-1 block text-muted-foreground">Search name or email</span>
                <input
                  value={contactQuery}
                  onChange={(e) => setContactQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setContactPage(1)
                      setContactSearch(contactQuery)
                    }
                  }}
                  placeholder="ada@ or Ada"
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                />
              </label>
              <button
                type="button"
                className="btn"
                disabled={contactsLoading}
                onClick={() => {
                  setContactPage(1)
                  setContactSearch(contactQuery)
                }}
              >
                Search
              </button>
              <button
                type="button"
                className="btn"
                disabled={contactsLoading}
                onClick={() => {
                  setContactQuery('')
                  setContactSearch('')
                  setContactPage(1)
                }}
              >
                Clear
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-1">
              {CONTACT_FILTERS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setContactFilter(id)
                    setContactPage(1)
                  }}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    contactFilter === id
                      ? 'bg-background text-foreground shadow-sm ring-1 ring-border'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <p className="mt-3 text-sm text-muted-foreground">
              {contactsLoading
                ? 'Loading…'
                : `${contactTotal.toLocaleString()} match${contactTotal === 1 ? '' : 'es'} · page ${contactPage} of ${contactPages}`}
            </p>

            <div className="mt-3 overflow-x-auto rounded-md border border-border">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-muted/40 text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Name</th>
                    <th className="px-3 py-2 font-medium">Email</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium">Sent day</th>
                    <th className="px-3 py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {!contactsLoading && contacts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-6 text-muted-foreground">
                        No contacts for this filter.
                      </td>
                    </tr>
                  ) : null}
                  {contacts.map((row) => {
                    const editing = editingEmail === row.email
                    return (
                      <tr key={row.email} className="align-top">
                        <td className="px-3 py-2">
                          {editing ? (
                            <input
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="w-full rounded-md border border-border bg-background px-2 py-1 text-sm"
                            />
                          ) : (
                            row.name || <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {editing ? (
                            <input
                              value={editEmail}
                              onChange={(e) => setEditEmail(e.target.value)}
                              className="w-full rounded-md border border-border bg-background px-2 py-1 text-sm"
                            />
                          ) : (
                            <span className="break-all">{row.email}</span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <StatusPill status={row.status} reason={row.reason} replied={row.replied} />
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">{row.sentDay || '—'}</td>
                        <td className="px-3 py-2">
                          {editing ? (
                            <div className="flex flex-wrap gap-1">
                              <button
                                type="button"
                                className="btn"
                                disabled={Boolean(busy)}
                                onClick={saveEdit}
                              >
                                Save
                              </button>
                              <button type="button" className="btn" onClick={cancelEdit}>
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              <button type="button" className="btn" onClick={() => startEdit(row)}>
                                Edit
                              </button>
                              {row.status === 'sent' ? (
                                <>
                                  <button
                                    type="button"
                                    className="btn"
                                    disabled={Boolean(busy)}
                                    onClick={() => run('contact-replied', { email: row.email, replied: !row.replied }, { reloadContacts: true })}
                                  >
                                    {row.replied ? 'Not replied' : 'Replied'}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn"
                                    disabled={Boolean(busy)}
                                    onClick={() =>
                                      run('contact-clear-sent', { email: row.email }, { reloadContacts: true })
                                    }
                                  >
                                    Mark unsent
                                  </button>
                                </>
                              ) : null}
                              {row.status === 'stopped' ? (
                                <button
                                  type="button"
                                  className="btn"
                                  disabled={Boolean(busy)}
                                  onClick={() =>
                                    run('contact-resubscribe', { email: row.email }, { reloadContacts: true })
                                  }
                                >
                                  Resubscribe
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn"
                                  disabled={Boolean(busy)}
                                  onClick={() =>
                                    run('unsubscribe', { email: row.email }, { reloadContacts: true })
                                  }
                                >
                                  Unsub
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn"
                                disabled={Boolean(busy)}
                                onClick={() => {
                                  if (!window.confirm(`Delete ${row.email} from the contact list?`)) return
                                  run('contact-delete', { email: row.email }, { reloadContacts: true })
                                }}
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="btn"
                disabled={contactPage <= 1 || contactsLoading}
                onClick={() => setContactPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn"
                disabled={contactPage >= contactPages || contactsLoading}
                onClick={() => setContactPage((p) => p + 1)}
              >
                Next
              </button>
              <button
                type="button"
                className="btn"
                disabled={contactsLoading}
                onClick={() => loadContacts()}
              >
                Refresh
              </button>
            </div>
          </DashPanel>

          <DashPanel title="Add contact" description="Adds one address to the outreach list (must be a valid email).">
            <div className="flex flex-wrap gap-2">
              <input
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                placeholder="Name (optional)"
                className="min-w-[160px] flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
              <input
                type="email"
                value={addEmail}
                onChange={(e) => setAddEmail(e.target.value)}
                placeholder="email@example.com"
                className="min-w-[220px] flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
              <button
                type="button"
                className="btn"
                disabled={Boolean(busy) || !addEmail.trim()}
                onClick={() =>
                  run('contact-add', { email: addEmail.trim(), name: addName.trim() }, { reloadContacts: true })
                }
              >
                {busy === 'contact-add' ? 'Adding…' : 'Add'}
              </button>
            </div>
          </DashPanel>
        </>
  )
}
