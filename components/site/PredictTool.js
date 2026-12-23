'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { HABIT_MAX, predictCopy as c, questions } from '@/config/predict'
import { cardSrc, cleanHabit, hoursLine, jar, phoneLine, resultHref, theoFor } from '@/libs/predict'
import { saveImage, shareOrCopy } from '@/libs/share'
import { useStatus } from './useStatus'

const FILL = { scroll: 'bg-quiet', chosen: 'bg-accent', rest: 'border border-line' }

function Question({ question, onAnswer, children }) {
  const heading = useRef(null)
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])

  function submitOwn(e) {
    e.preventDefault()
    const own = cleanHabit(new FormData(e.currentTarget).get('own'))
    if (own) onAnswer(own)
  }

  return (
    <section className="max-w-2xl">
      {children}
      <h2 ref={heading} tabIndex={-1} className="heading mt-3 outline-none">
        {question.title}
      </h2>
      <p className="mt-3 text-body/85">{question.note}</p>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {question.choices.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            onClick={() => onAnswer(value)}
            className="min-h-14 rounded-xl border border-line bg-ink-soft/60 px-4 text-lg text-paper transition-colors hover:border-accent hover:text-accent"
          >
            {label}
          </button>
        ))}
      </div>
      {question.own ? (
        <form onSubmit={submitOwn} className="mt-6 flex gap-3">
          <input
            name="own"
            required
            maxLength={HABIT_MAX}
            autoComplete="off"
            aria-label={question.own}
            placeholder={question.own}
            className="min-h-12 min-w-0 flex-1 rounded-xl border border-line bg-ink px-4 text-paper outline-none placeholder:text-quiet focus:border-accent"
          />
          <button type="submit" className="btn-solid">
            Next
          </button>
        </form>
      ) : null}
    </section>
  )
}

function Future({ title, theo, marbles, lines }) {
  return (
    <section className="rounded-xl border border-line bg-ink-soft/60 p-5 md:p-6">
      <h3 className="heading-sm">{title}</h3>
      <div className="mt-4 grid grid-cols-2 items-end gap-4">
        <Image src={theo} alt="" width={733} height={720} className="h-auto w-full" />
        <div className="predict-jar" aria-hidden>
          {marbles.map((kind, i) => (
            <span key={i} style={{ '--i': i }} className={`predict-marble ${FILL[kind]}`} />
          ))}
        </div>
      </div>
      {lines.map((line, i) => (
        <p key={line} className={i ? 'mt-1 text-sm text-body/75' : 'mt-5 text-lg text-paper'}>
          {line}
        </p>
      ))}
    </section>
  )
}

function Result({ answers, friend, onRestart }) {
  const { phone, habit, swap } = answers
  const [status, run] = useStatus()
  const headline = hoursLine(answers)
  const save = () => run(() => saveImage(cardSrc(answers, true), 'my-2036.png'), 'Saved')
  const share = () =>
    run(() =>
      shareOrCopy({ title: c.title, text: `My 2036: ${headline}. What’s yours?`, url: new URL(resultHref(answers), window.location.origin).href })
    )

  return (
    <>
      <p className="kicker">{friend ? c.friend : c.mine}</p>
      <h2 className="mt-3 break-words font-display text-5xl tracking-wide text-accent md:text-7xl">{headline}.</h2>
      <p className="lede">From {swap} minutes a day that used to go to a phone.</p>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <Future title={c.same} theo="/predict/theo-sofa.png" marbles={jar(phone)} lines={[phoneLine(phone), `0 hours of ${habit}`]} />
        <Future title={`${swap} minutes swapped`} theo={theoFor(habit)} marbles={jar(phone - swap, swap)} lines={[headline, phoneLine(phone - swap)]} />
      </div>
      <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-body">
        {Object.entries({ scroll: 'Phone', chosen: habit, rest: c.rest }).map(([kind, label]) => (
          <li key={kind} className="flex items-center gap-2">
            <span className={`h-3 w-3 rounded-full ${FILL[kind]}`} aria-hidden />
            {label}
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-wrap items-center gap-5">
        {friend ? (
          <button type="button" className="btn-solid" onClick={onRestart}>
            What’s yours?
          </button>
        ) : (
          <>
            <button type="button" className="btn-solid" onClick={share}>
              Share my 2036
            </button>
            <button type="button" className="nav-link" onClick={save}>
              Save card
            </button>
            <button type="button" className="nav-link" onClick={onRestart}>
              Start again
            </button>
          </>
        )}
        <span className="text-sm text-quiet" aria-live="polite">
          {status}
        </span>
      </div>
      <p className="mt-8 max-w-xl text-sm text-quiet">{c.note}</p>
    </>
  )
}

/** `shared`: a friend's answers from the link; "What's yours?" clears them and starts the questions. `children` show under a result. */
export default function PredictTool({ shared, children }) {
  const [answers, setAnswers] = useState(shared || {})
  const step = questions.findIndex((q) => !(q.key in answers))
  const question = questions[step]

  if (!question) {
    return (
      <>
        <Result answers={answers} friend={answers === shared} onRestart={() => setAnswers({})} />
        {children}
      </>
    )
  }

  const back = () => setAnswers(Object.fromEntries(Object.entries(answers).slice(0, -1)))
  return (
    <Question key={question.key} question={question} onAnswer={(value) => setAnswers({ ...answers, [question.key]: value })}>
      <p className="kicker flex min-h-10 items-center gap-5">
        {step + 1} of {questions.length}
        {step ? (
          <button type="button" className="nav-link" onClick={back}>
            Back
          </button>
        ) : null}
      </p>
    </Question>
  )
}
