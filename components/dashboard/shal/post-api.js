/** Personal posts API: reads everything, or runs one `{ action, ... }`. */
export async function postApi(body) {
  const res = await fetch(
    '/api/shal-social',
    body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body) }
      : { credentials: 'same-origin', cache: 'no-store' }
  )
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data
}
