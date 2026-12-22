import fs from 'fs'
import os from 'os'
import path from 'path'

jest.mock('@/libs/mongo-uri', () => ({ mongoUri: () => '' }))

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hidden-'))
fs.mkdirSync(path.join(dir, 'data'))
jest.spyOn(process, 'cwd').mockReturnValue(dir)
const { hiddenToday, hideToday } = require('@/libs/dashboard-hidden')

test('a crossed-out Today row stays hidden for the rest of the Bangladesh day only', async () => {
  const noon = Date.parse('2026-12-22T06:00:00Z')
  await hideToday('💡 5 open ideas', noon)
  expect(await hiddenToday(noon + 3_600_000)).toEqual(['💡 5 open ideas'])
  expect(await hiddenToday(Date.parse('2026-12-23T06:00:00Z'))).toEqual([])
})
