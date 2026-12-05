import { retryOnce } from '@/libs/social/retry'

test('temporary errors are retried once; real errors are not', async () => {
  const flaky = jest.fn().mockRejectedValueOnce(new Error('fetch failed')).mockResolvedValue({ ok: 1 })
  await expect(retryOnce(flaky)).resolves.toEqual({ ok: 1 })
  expect(flaky).toHaveBeenCalledTimes(2)
  const broken = jest.fn().mockRejectedValue(new Error('Error validating access token'))
  await expect(retryOnce(broken)).rejects.toThrow(/access token/)
  expect(broken).toHaveBeenCalledTimes(1)
})
