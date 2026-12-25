'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/libs/cn'
import { fieldClass } from './ui'

const Range = ({ label, value, min = 1, max = 10, onChange }) => (
  <label className="flex flex-col gap-1 text-sm">
    <span className="flex justify-between">
      <span>{label}</span>
      <span className="text-muted-foreground">{value}</span>
    </span>
    <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(+e.target.value)} className="accent-primary" />
  </label>
)

const Meter = ({ pct }) => (
  <div className="h-2 overflow-hidden rounded-full bg-muted">
    <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
  </div>
)

/** Rate each item; the lowest one gets its fix. */
function Sliders({ sliders }) {
  const [v, setV] = useState(() => sliders.map(() => 5))
  const low = v.indexOf(Math.min(...v))
  const flat = v.every((x) => x === v[0])
  return (
    <div className="space-y-3">
      {sliders.map((s, i) => (
        <Range key={s.label} label={s.label} value={v[i]} onChange={(n) => setV(v.map((x, j) => (j === i ? n : x)))} />
      ))}
      <p className="text-sm">
        {flat ? (
          'Move the sliders to see which one is weakest.'
        ) : (
          <>
            Weakest: <strong>{sliders[low].label}</strong>. {sliders[low].fix}
          </>
        )}
      </p>
    </div>
  )
}

/** Fill the blanks; the sentence builds as you type. */
function Fields({ fields, template }) {
  const [v, setV] = useState({})
  const text = template.replace(/\{(\w+)\}/g, (_, k) => v[k]?.trim() || '…')
  return (
    <div className="space-y-3">
      {fields.map((f) => (
        <label key={f.id} className="block space-y-1 text-sm">
          <span>{f.label}</span>
          <input
            className={cn(fieldClass, 'w-full')}
            placeholder={f.placeholder}
            value={v[f.id] || ''}
            onChange={(e) => setV({ ...v, [f.id]: e.target.value })}
          />
        </label>
      ))}
      <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm font-medium">{text}</p>
    </div>
  )
}

/** Move through a goal; the note changes with the stage. */
function Bar({ max, notes }) {
  const [n, setN] = useState(0)
  return (
    <div className="space-y-3">
      <Range label="Steps done" value={n} min={0} max={max} onChange={setN} />
      <Meter pct={(n / max) * 100} />
      <p className="text-sm">
        {max - n} to go. {notes.find((x) => n <= x.upTo)?.text}
      </p>
    </div>
  )
}

/** How much a 100-point reward pulls today as it moves further away (illustrative hyperbolic curve). */
function Discount({ note }) {
  const [days, setDays] = useState(0)
  const pull = Math.round(100 / (1 + 0.1 * days))
  return (
    <div className="space-y-3">
      <Range label="Days away" value={days} min={0} max={60} onChange={setDays} />
      <Meter pct={pull} />
      <p className="text-sm">
        Pull today: <strong>{pull}</strong> of 100. {note}
      </p>
    </div>
  )
}

/** Guess a number first, then reveal the real one. */
function Guess({ min, max, answer, unit = '', reveal }) {
  const [g, setG] = useState(Math.round((min + max) / 2))
  const [shown, setShown] = useState(false)
  return (
    <div className="space-y-3">
      <Range
        label="Your guess"
        value={g}
        min={min}
        max={max}
        onChange={(n) => {
          setG(n)
          setShown(false)
        }}
      />
      <Button size="sm" variant="outline" onClick={() => setShown(true)}>
        Reveal
      </Button>
      {shown ? (
        <p className="text-sm">
          You guessed <strong>{`${g}${unit}`}</strong>. Answer: <strong>{`${answer}${unit}`}</strong>. {reveal}
        </p>
      ) : null}
    </div>
  )
}

const demos = { sliders: Sliders, fields: Fields, bar: Bar, discount: Discount, guess: Guess }

/** Renders the lesson's demo from its data (`kind` picks the component). */
export function Demo({ demo }) {
  const Component = demos[demo.kind]
  return Component ? (
    <div className="space-y-3">
      <p className="text-sm font-medium">{demo.prompt}</p>
      <Component {...demo} />
    </div>
  ) : null
}
