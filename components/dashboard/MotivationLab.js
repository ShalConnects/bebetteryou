'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { tabItem, tabList } from '@/components/ui/tabs'
import { Questions } from './LearnPanel'
import { Demo } from './MotivationDemos'

const storeKey = 'motivation-lab-learned'

const Section = ({ title, children }) => (
  <section className="space-y-2">
    <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</h3>
    {children}
  </section>
)

/** Eight motivation ideas, one at a time: story, try it, quiz, then a task for BeBetterYou. Learned ticks stay in this browser. */
export default function MotivationLab({ lab }) {
  const [id, setId] = useState(lab.lessons[0].id)
  const lesson = lab.lessons.find((l) => l.id === id)
  const [learned, setLearned] = useState([])
  useEffect(() => {
    try {
      setLearned(JSON.parse(localStorage.getItem(storeKey)) || [])
    } catch {}
  }, [])

  function toggle() {
    const next = learned.includes(id) ? learned.filter((x) => x !== id) : [...learned, id]
    setLearned(next)
    try {
      localStorage.setItem(storeKey, JSON.stringify(next))
    } catch {}
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{`${learned.length} of ${lab.lessons.length} learned`}</p>
      <nav aria-label="Lessons" className="-mx-1 overflow-x-auto">
        <div className={tabList}>
          {lab.lessons.map((l, i) => (
            <button key={l.id} type="button" onClick={() => setId(l.id)} className={tabItem(l.id === id)}>
              {`${learned.includes(l.id) ? '✓ ' : ''}${i + 1}. ${l.title}`}
            </button>
          ))}
        </div>
      </nav>
      <article key={lesson.id} className="space-y-5 rounded-xl border border-border bg-card p-4 md:p-6">
        <header className="space-y-1">
          <h2 className="font-display text-xl tracking-wide">{lesson.title}</h2>
          <p className="text-sm text-muted-foreground">{lesson.tagline}</p>
          <p className="text-xs text-muted-foreground" title={lab.levels[lesson.evidence.level]}>
            Evidence: <strong>{lesson.evidence.level}</strong>. {lesson.evidence.note}
          </p>
        </header>
        <Section title="Story">
          <p className="text-sm">{lesson.story}</p>
        </Section>
        <Section title="Try it">
          <Demo demo={lesson.demo} />
        </Section>
        <Section title="Quiz">
          <Questions questions={lesson.quiz} />
        </Section>
        <Section title="Use it on BeBetterYou">
          <p className="text-sm">{lesson.task}</p>
        </Section>
        <Button size="sm" variant={learned.includes(id) ? 'outline' : 'default'} onClick={toggle}>
          {learned.includes(id) ? '✓ Learned (tap to undo)' : '✓ Got it'}
        </Button>
      </article>
    </div>
  )
}
