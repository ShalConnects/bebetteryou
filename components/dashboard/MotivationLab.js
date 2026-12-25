'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { tabItem, tabList } from '@/components/ui/tabs'
import { nextLab } from '@/libs/lab-plan'
import { DashError } from './ui'
import LevelTest from './LevelTest'
import { Questions } from './LearnPanel'
import { Demo } from './MotivationDemos'
import { postToday } from './today-api'

const Section = ({ title, children }) => (
  <section className="space-y-2">
    <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</h3>
    {children}
  </section>
)

const firstOpen = (level, done) => (level.lessons.find((l) => !done.includes(l.id)) || level.lessons[0]).id

/** Levels from basics up. Each lesson: story, try it, quiz, a task. Each level ends with a test. Progress and the streak are saved on the server. */
export default function MotivationLab({ lab, progress: first = { done: [], streak: 0, today: false } }) {
  const [progress, setProgress] = useState(first)
  const [error, setError] = useState('')
  const next = nextLab(lab.levels, first.done)
  const [levelId, setLevelId] = useState((next?.level || lab.levels[0]).id)
  const [tab, setTab] = useState((next?.lesson || lab.levels[0].lessons[0]).id)
  const { done, streak, today } = progress
  const level = lab.levels.find((l) => l.id === levelId)
  const lesson = level.lessons.find((l) => l.id === tab)
  const total = lab.levels.reduce((n, l) => n + l.lessons.length, 0)
  const learned = (id) => done.includes(id)

  async function mark(id, off) {
    try {
      setProgress(await postToday({ action: 'lab', id, off }))
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {`${streak ? `${streak} ${streak === 1 ? 'day' : 'days'} in a row` : 'No streak yet'}. ${today ? 'Today is done ✓' : 'Learn one lesson today to keep it going.'} ${done.filter((id) => !id.startsWith('test:')).length} of ${total} lessons learned.`}
      </p>
      <DashError>{error}</DashError>
      <nav aria-label="Levels" className="-mx-1 overflow-x-auto">
        <div className={tabList}>
          {lab.levels.map((l, i) => (
            <button
              key={l.id}
              type="button"
              className={tabItem(l.id === levelId)}
              onClick={() => {
                setLevelId(l.id)
                setTab(firstOpen(l, done))
              }}
            >
              {`${learned(`test:${l.id}`) ? '✓ ' : ''}Level ${i + 1}: ${l.title}`}
            </button>
          ))}
        </div>
      </nav>
      <p className="text-sm text-muted-foreground">{level.blurb}</p>
      <nav aria-label="Lessons" className="-mx-1 overflow-x-auto">
        <div className={tabList}>
          {[...level.lessons, { id: 'test', title: 'Level test' }].map((l, i) => (
            <button key={l.id} type="button" onClick={() => setTab(l.id)} className={tabItem(l.id === tab)}>
              {l.id === 'test' ? `${learned(`test:${level.id}`) ? '✓ ' : ''}${l.title}` : `${learned(l.id) ? '✓ ' : ''}${i + 1}. ${l.title}`}
            </button>
          ))}
        </div>
      </nav>
      <article key={`${level.id}:${tab}`} className="space-y-5 rounded-xl border border-border bg-card p-4 md:p-6">
        {lesson ? (
          <>
            <header className="space-y-1">
              <h2 className="font-display text-xl tracking-wide">{lesson.title}</h2>
              <p className="text-sm text-muted-foreground">{lesson.tagline}</p>
              <p className="text-xs text-muted-foreground" title={lab.evidence[lesson.evidence.level]}>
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
            <Section title={level.taskTitle}>
              <p className="text-sm">{lesson.task}</p>
            </Section>
            <Button size="sm" variant={learned(lesson.id) ? 'outline' : 'default'} onClick={() => mark(lesson.id, learned(lesson.id))}>
              {learned(lesson.id) ? '✓ Learned (tap to undo)' : '✓ Got it'}
            </Button>
          </>
        ) : (
          <>
            <h2 className="font-display text-xl tracking-wide">{`Level test: ${level.title}`}</h2>
            <LevelTest level={level} passed={learned(`test:${level.id}`)} onPass={() => mark(`test:${level.id}`)} />
          </>
        )}
      </article>
    </div>
  )
}
