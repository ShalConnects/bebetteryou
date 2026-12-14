import Link from 'next/link'
import { Button } from '@/components/ui/button'
import YtChats from '@/components/dashboard/YtChats'
import { ytTrends } from '@/config/yt-trends'
import { RESEARCH_URL } from '@/libs/yt-trends/plan'

/** How YouTube video ideas are found and made (Content → YT trend). Not the daily trend card. */
const STEPS = [
  ['An idea arrives (daily, 8 pm)', `Popular Shorts from the last ${ytTrends.days} days are ranked by views for their channel size. AI picks the one that fits best and writes an original chat. Post it the same night.`],
  ['Copy', 'Pick a day and press Copy chat on the one you like. It is ticked on the Ideas page, goes on the calendar at 11 pm that day and its next steps open under the card. Press Comment pinned when done.'],
  ['Make the video', 'Paste into Terminal on your Mac and press Enter. Each video gets its own folder in fables/chats.'],
  ['Make other formats', 'Ask AI, or use a CapCut or Canva template.'],
  ['Publish', 'Upload and schedule in YouTube Studio. Once it is live, post a comment and pin it.'],
]

export default function YtTrendGuide({ ideas, taken }) {
  return (
    <div className="space-y-4">
      <ol className="list-decimal space-y-3 pl-5">
        {STEPS.map(([title, text]) => (
          <li key={title} className="text-sm text-muted-foreground">
            <p className="text-paper">{title}</p>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" asChild>
          <a href={RESEARCH_URL} target="_blank" rel="noreferrer">Open Studio Research</a>
        </Button>
        <Button size="sm" variant="outline" asChild>
          <Link href="/dashboard/ideas">Open Ideas</Link>
        </Button>
      </div>
      <YtChats ideas={ideas} taken={taken} />
    </div>
  )
}
