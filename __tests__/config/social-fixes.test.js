import { socialFix } from '@/config/social-fixes'

test('known errors map to a cause; unknown ones get the network checklist', () => {
  expect(socialFix('instagram', 'Error validating access token: Session has expired')?.cause).toMatch(/Login expired/)
  expect(socialFix('youtube', 'invalid_grant: Token has been expired or revoked.')?.cause).toMatch(/withdrawn/)
  expect(socialFix('x', 'CreditsDepleted (402)')?.cause).toMatch(/credits/)
  expect(socialFix('telegram', 'Bad Request: chat not found')?.cause).toMatch(/admin/)
  expect(socialFix('threads', 'Token renewal failed — paste a new token: x')?.cause).toMatch(/Threads token/)
  expect(socialFix('bluesky', 'something odd').steps.length).toBeGreaterThan(1)
  expect(socialFix('telegram', 'fetch failed')?.cause).toMatch(/Temporary/)
  expect(socialFix('facebook', '')).toBeNull()
})
