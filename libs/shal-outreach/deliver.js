import { FROM_ADDRESS, outreachLetter, resolveFrom } from './letter.js'
import { unsubUrlFor } from './store.js'

/** Sends via ShalConnects Resend only — never BeBetterYou RESEND_API_KEY. */
/** What happened to a sent email, from Resend: `{ id, to, last_event, created_at, subject }`. */
export async function emailStatus(id) {
  const key = process.env.SHALCONNECTS_RESEND_API_KEY?.trim()
  const res = await fetch(`https://api.resend.com/emails/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${key}` } })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body?.message || `Resend ${res.status}`)
  const { to, last_event, created_at, subject } = body
  return { id, to, last_event, created_at, subject }
}

export async function deliverEmail(to, letter = outreachLetter({ email: to })) {
  const key = process.env.SHALCONNECTS_RESEND_API_KEY?.trim()
  if (!key) throw new Error('Set SHALCONNECTS_RESEND_API_KEY (ShalConnects Resend, not BeBetterYou).')

  const payload = letter

  const unsubUrl = unsubUrlFor(to)
  const listUnsub = unsubUrl
    ? `<mailto:${FROM_ADDRESS}?subject=unsubscribe>, <${unsubUrl}>`
    : `<mailto:${FROM_ADDRESS}?subject=unsubscribe>`

  const headers = [{ name: 'List-Unsubscribe', value: listUnsub }]
  if (unsubUrl) {
    headers.push({ name: 'List-Unsubscribe-Post', value: 'List-Unsubscribe=One-Click' })
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: resolveFrom(),
      to: [to],
      reply_to: FROM_ADDRESS,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
      headers,
    }),
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = body?.message || body?.error || JSON.stringify(body) || res.statusText
    throw new Error(String(msg))
  }
  return body
}
