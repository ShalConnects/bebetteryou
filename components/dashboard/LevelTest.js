'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Questions } from './LearnPanel'

const PASS = 0.7
const size = 10
const shuffle = (list) => [...list].sort(() => Math.random() - 0.5)

function Round({ level, passed, onPass, again }) {
  const [qs] = useState(() => shuffle(level.lessons.flatMap((l) => l.quiz.map((q) => ({ ...q, lesson: l.title })))).slice(0, size))
  const [picks, setPicks] = useState({})
  const wrong = (p) => qs.filter((q, i) => p[i] !== q.answer)
  const finished = Object.keys(picks).length === qs.length
  const missed = wrong(picks)

  function pick(qi, oi) {
    const next = { ...picks, [qi]: oi }
    setPicks(next)
    if (Object.keys(next).length === qs.length && 1 - wrong(next).length / qs.length >= PASS) onPass()
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {`${qs.length} questions from this level. ${Math.round(PASS * 100)}% passes.`}
        {passed ? ' Level passed ✓' : ''}
      </p>
      <Questions questions={qs} onPick={pick} />
      {finished ? (
        <div className="space-y-2 rounded-lg border border-border p-3 text-sm">
          <p className="font-medium">{`${qs.length - missed.length} of ${qs.length} right.`}</p>
          {missed.length ? <p className="text-muted-foreground">{`Review: ${[...new Set(missed.map((q) => q.lesson))].join(', ')}.`}</p> : null}
          <Button size="sm" variant="outline" onClick={again}>
            New test
          </Button>
        </div>
      ) : null}
    </div>
  )
}

/** Up to 10 questions drawn from the level's lessons, in random order; passing saves `test:<level>`. Missed ones point back to their lesson. */
export default function LevelTest(props) {
  const [round, setRound] = useState(0)
  return <Round key={round} {...props} again={() => setRound(round + 1)} />
}
