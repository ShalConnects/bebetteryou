/** Browser side of the AI detect pass; throws with the server's message on failure. */
export async function detectQuotesRequest(texts) {
  const res = await fetch('/api/quotes/author', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ detect: texts }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Detect failed')
  return data.detected
}
