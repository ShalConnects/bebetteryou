import fs from 'fs'
import os from 'os'
import path from 'path'

jest.mock('@/libs/mongo-uri', () => ({ mongoUri: () => '' }))

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ideas-'))
fs.mkdirSync(path.join(dir, 'data'))
jest.spyOn(process, 'cwd').mockReturnValue(dir)
const { countOpenIdeas, readIdeas, saveIdea } = require('@/libs/ideas/store')

test('add, tick and delete ideas; open ones stay on top', async () => {
  const a = await saveIdea({ text: 'Theme page for gratitude', tag: 'Site' })
  await new Promise((r) => setTimeout(r, 5))
  const b = await saveIdea({ text: 'Pinterest boards per theme' })
  expect((await readIdeas()).map((i) => i.text)).toEqual(['Pinterest boards per theme', 'Theme page for gratitude'])
  await saveIdea({ id: b.id, done: true })
  expect((await readIdeas()).map((i) => [i.text, i.done])).toEqual([
    ['Theme page for gratitude', false],
    ['Pinterest boards per theme', true],
  ])
  await saveIdea({ id: a.id, remove: true })
  expect((await readIdeas()).map((i) => i.id)).toEqual([b.id])
  expect(await saveIdea({ id: a.id, done: true })).toBeNull()
  expect((await saveIdea({ id: b.id, text: 'Boards per theme', tag: 'Social' })).text).toBe('Boards per theme')
  expect(await countOpenIdeas()).toBe(0)
})

test('an ignored idea disappears from the list and the open count', async () => {
  const a = await saveIdea({ text: 'Skip me' })
  expect(await countOpenIdeas()).toBe(1)
  await saveIdea({ id: a.id, ignored: true })
  expect((await readIdeas()).map((i) => i.id)).not.toContain(a.id)
  expect(await countOpenIdeas()).toBe(0)
})

test('YT trend chats are not counted as open notes', async () => {
  const before = await countOpenIdeas()
  await saveIdea({ text: 'A trend chat', tag: require('@/config/yt-trends').ytTrends.tag })
  expect(await countOpenIdeas()).toBe(before)
})
