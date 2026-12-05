/** POST to the ShalConnects Today API; throws the server's error message. */
export async function postToday(body) {
  const res = await fetch('/api/shal-today', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data
}
