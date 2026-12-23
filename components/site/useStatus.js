import { useState } from 'react'

/** Runs an action and keeps its short message; closing a share sheet isn't an error. */
export function useStatus() {
  const [status, setStatus] = useState('')
  async function run(fn, done) {
    try {
      setStatus((await fn()) || done || '')
    } catch (err) {
      if (err?.name !== 'AbortError') setStatus('Something went wrong')
    }
  }
  return [status, run]
}
