/**
 * @jest-environment node
 */
import { renderToString } from 'react-dom/server'
import PostDetail from '@/components/dashboard/shal/PostDetail'

const buttons = (status, results = {}) => {
  const html = renderToString(<PostDetail post={{ id: 'a', text: 'Hi', networks: ['x'], status, results, runAt: '2026-12-26T14:00:00Z', createdAt: '2026-12-25T14:00:00Z' }} />)
  return ['Edit post', 'Retry failed', 'Mark as posted', 'Cancel post', 'Remove'].filter((label) => html.includes(label))
}

test('each post offers only what can still be done with it', () => {
  expect(buttons('pending')).toEqual(['Edit post', 'Cancel post'])
  expect(buttons('failed', { x: { ok: false, error: 'Token expired' } })).toEqual(['Retry failed', 'Mark as posted', 'Remove'])
  expect(buttons('done', { x: { ok: true } })).toEqual([])
})
