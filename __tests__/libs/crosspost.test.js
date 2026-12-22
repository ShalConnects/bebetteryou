const saved = []
let clock = 0

jest.mock('@/data/fables.json', () => ({
  site: 'https://site.test',
  shortsFrom: '2026-12-01T00:00:00Z',
  crossPostFrom: '2026-12-13T00:00:00Z',
  fables: [{ n: 1, name: 'One', liveAt: '2026-12-14T00:00:00Z', title: 't', body: 'b', hashtags: '#x', series: 'Trend' }],
  shorts: [
    { n: 1, parent: 1, at: '2026-12-15T00:00:00Z', title: 'a' },
    { n: 2, parent: 1, at: '2026-12-15T00:00:00Z', title: 'b' },
  ],
}))
jest.mock('@/libs/fables/store', () => ({
  readFableTasks: async () => ({
    'fable-1': { link: 'L', videoUrl: 'V', results: [] },
    'short-1': { link: 'L', videoUrl: 'V', results: [] },
    'short-2': { link: 'L', videoUrl: 'V', results: [] },
  }),
  saveFableTask: async (key, patch) => saved.push([key, patch.results.map((r) => `${r.id}:${r.ok}`)]),
}))
jest.mock('@/libs/social', () => ({ readyNetworks: async () => ['facebook', 'linkedin', 'instagram'].map((id) => ({ id, ready: true })) }))
jest.mock('@/libs/social/retry', () => ({ retryOnce: (post) => post() }))
jest.mock('@/libs/social/video-posters', () => ({
  VIDEO_POSTERS: {
    facebook: async () => ({ url: 'https://fb.test/1' }),
    linkedin: async () => {
      throw new Error('boom')
    },
    instagram: async () => ({ url: 'https://ig.test/1' }),
  },
}))

const { crossPostFables } = require('@/libs/fables/crosspost')
const now = new Date('2026-12-20T00:00:00Z')

beforeEach(() => {
  saved.length = 0
  clock = 0
  jest.spyOn(Date, 'now').mockImplementation(() => clock)
})

test('every network result is saved as it finishes, failures included', async () => {
  await crossPostFables(now)
  const fable = saved.filter(([key]) => key === 'fable-1').map(([, r]) => r)
  expect(fable.at(-1).sort()).toEqual(['facebook:true', 'linkedin:false'])
  expect(saved.some(([key]) => key === 'short-1')).toBe(true)
})

test('starts no new video once the run is past its time budget', async () => {
  let calls = 0
  Date.now.mockImplementation(() => (calls++ === 0 ? 0 : 130_000)) // first call is the start; every later check is 130 s in
  expect(await crossPostFables(now)).toEqual([])
  expect(saved).toEqual([])
})
