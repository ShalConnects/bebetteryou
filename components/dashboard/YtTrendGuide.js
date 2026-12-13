import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { RESEARCH_URL } from '@/libs/fables/whowins'

/** How YouTube video ideas are found and made (Content → YT trend). Not the daily trend card. */
const STEPS = [
  [
    'Check (Monday and Thursday)',
    'Open Studio Research, filter to Shorts from the last 7 days, and pick high outlier scores, especially from small channels. Use the topic, never copy the video.',
  ],
  ['Save', 'Add 5 ideas to the Ideas page, one line each: topic, format, opening line.'],
  [
    'Make a text chat yourself',
    'In fables/chats, copy gym.txt, rename it (phone.txt) and change the words. In the BeBetterYou folder run: sh fables/_pipeline/chat.sh phone. The video, thumbnail and subtitles appear in fables/chats/phone.',
  ],
  ['Make other formats', 'Ask AI, or use a CapCut or Canva template.'],
  ['Publish', 'Upload and schedule in YouTube Studio. Once it is live, post a comment and pin it.'],
]

export default function YtTrendGuide() {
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
    </div>
  )
}
