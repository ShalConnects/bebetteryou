import data from '@/data/fables.json'
import { fableDescription, shortDescription } from '@/libs/fables/plan'
import { SITE_BLOCK_MARK, siteBlock } from '@/libs/site-links'
import { youtubeDescription } from '@/libs/social/providers/youtube'

const site = 'https://bebetteryou.online'

describe('site links block', () => {
  it('lists what the site offers and discloses the affiliate books', () => {
    const block = siteBlock(site)
    expect(block.startsWith(SITE_BLOCK_MARK)).toBe(true)
    for (const path of ['/quotes', '/blog', '/books', '/shop']) expect(block).toContain(`${site}${path}`)
    expect(block).toContain('As an Amazon Associate')
  })

  it('closes every kind of YouTube description', () => {
    const fable = data.fables[0]
    const short = data.shorts[0]
    expect(fableDescription(fable, data)).toContain(SITE_BLOCK_MARK)
    expect(shortDescription(short, fable, 'https://youtu.be/x', site)).toContain(SITE_BLOCK_MARK)
    expect(youtubeDescription({ n: 1, text: 'Try again.' }, 'Try again.')).toContain(SITE_BLOCK_MARK)
  })

  it('keeps #Shorts last so search still sees it', () => {
    expect(youtubeDescription({ n: 1, text: 'Try again.' }, 'Try again.').endsWith('#Shorts')).toBe(true)
  })
})
