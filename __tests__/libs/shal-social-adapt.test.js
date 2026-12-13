import { adapt, chunk, SEP, xLength } from '@/libs/shal-social/adapt'

describe('personal post adapter', () => {
  const link = 'https://shalconnects.com/work'

  it('moves the link out of the post and keeps at most 5 / 2 / 3 hashtags', () => {
    const out = adapt(`Shipped a faster store today. ${link}\n\n#a #b #c #d #e #f #g`)
    expect(out.linkedin.text).not.toContain('http')
    expect(out.linkedin.comment).toBe(link)
    expect(out.linkedin.text.match(/#/g)).toHaveLength(5)
    expect(out.x.text.split(SEP)[0].match(/#/g)).toHaveLength(2)
    expect(out.facebook.text.match(/#/g)).toHaveLength(3)
    expect(out.x.text.split(SEP).at(-1)).toBe(link)
  })

  it('turns extra hashtags inside a sentence into plain words', () => {
    expect(adapt('I love #shopify and #seo and #speed').x.text).toBe('I love #shopify and #seo and speed')
  })

  it('splits long text into a numbered thread of at most 280 characters', () => {
    const long = Array.from({ length: 12 }, (_, i) => `Sentence number ${i + 1} says something useful here.`).join(' ')
    const parts = adapt(long).x.text.split(SEP)
    expect(parts.length).toBeGreaterThan(1)
    parts.forEach((p, i) => {
      expect(p.length).toBeLessThanOrEqual(280)
      expect(p).toContain(`(${i + 1}/${parts.length})`)
    })
  })

  it('counts as X does, so bullets and bare domains still split into a thread', () => {
    const post = `${'• Deep work, block one\n'.repeat(11)}\nshalconnects.com`
    expect(post.length).toBeLessThanOrEqual(280)
    const parts = adapt(post).x.text.split(SEP)
    expect(parts.length).toBeGreaterThan(1)
    parts.forEach((p) => expect(xLength(p)).toBeLessThanOrEqual(280))
  })

  it('keeps a short post as one tweet', () => {
    expect(adapt('Short and sweet.').x.text).toBe('Short and sweet.')
  })

  it('breaks one long block into short LinkedIn paragraphs', () => {
    const block = 'One two three four five. '.repeat(14).trim()
    expect(adapt(block).linkedin.text.split('\n\n').length).toBeGreaterThan(3)
  })

  it('ends Facebook posts on a question, ahead of hashtags, once', () => {
    expect(adapt('Big news today.\n\n#shopify').facebook.text).toBe('Big news today.\n\nWhat do you think?\n\n#shopify')
    expect(adapt('Which theme do you prefer?').facebook.text).toBe('Which theme do you prefer?')
  })

  it('chunks without losing words', () => {
    const text = 'word '.repeat(200).trim()
    expect(chunk(text, 100).join(' ')).toBe(text)
  })
})

test('linkInPost keeps the link in every post and leaves no comment', () => {
  const out = adapt('Big news https://example.com/x', { linkInPost: true })
  expect(out.linkedin.text).toContain('https://example.com/x')
  expect(out.facebook.text).toContain('https://example.com/x')
  expect(out.x.text).toContain('https://example.com/x')
  expect(out.linkedin.comment).toBe('')
  expect(adapt('Big news https://example.com/x').linkedin.comment).toBe('https://example.com/x')
})
