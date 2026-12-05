/**
 * @jest-environment node
 */
import { renderToString } from 'react-dom/server'
import OutreachBoard from '@/components/dashboard/OutreachBoard'
import ContactsTab from '@/components/dashboard/outreach/ContactsTab'
import SendsTab from '@/components/dashboard/outreach/SendsTab'
import ToolsTab from '@/components/dashboard/outreach/ToolsTab'

const status = {
  valid: 10, remaining: 5, sentTotal: 20, usedToday: 3, cap: 30, roomToday: 27, replied: 1, unsubscribed: 0, bounced: 2, complained: 0,
  health: { paused: true, bad: 26, window: 100, rate: 0.26 }, bounceReasons: {}, recentSent: [], recentUnsubscribed: [], recentEvents: [], recentRemoved: [],
}
const noop = () => {}

test('outreach overview renders with the paused notice', () => {
  const html = renderToString(<OutreachBoard initialStatus={status} initialPreview={null} />)
  expect(html).toContain('Valid on list')
  expect(html).toContain('Daily sending is paused')
})

test('the other tabs render without missing pieces', () => {
  const props = { status, contacts: [], contactFilter: 'all', contactPage: 1, contactPages: 1, contactTotal: 0, run: noop, busy: '', message: '', error: '', sendProgress: null, csv: '', fileName: '', confirmedOptIn: false, importMode: 'merge', unsubEmail: '', addName: '', addEmail: '', editName: '', editEmail: '', editingEmail: '', contactQuery: '', contactsLoading: false }
  const all = { ...props, setAddEmail: noop, setAddName: noop, setContactFilter: noop, setContactPage: noop, setContactQuery: noop, setContactSearch: noop, setEditEmail: noop, setEditName: noop, cancelEdit: noop, saveEdit: noop, startEdit: noop, loadContacts: noop, load: noop, onFile: noop, setConfirmedOptIn: noop, setCsv: noop, setError: noop, setImportMode: noop, setUnsubEmail: noop }
  for (const Tab of [ContactsTab, ToolsTab, SendsTab]) expect(() => renderToString(<Tab {...all} />)).not.toThrow()
})
