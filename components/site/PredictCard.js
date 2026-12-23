import { predictCopy as c } from '@/config/predict'
import { hoursLine, jar, phoneLine } from '@/libs/predict'

/** Site colours as hex: the image renderer can't read CSS variables. */
const INK = '#0a140e'
const PAPER = '#e9fdf0'
const QUIET = '#7a9e86'
const ACCENT = '#34d399'
const FILL = { scroll: { background: QUIET }, chosen: { background: ACCENT }, rest: { border: '2px solid #25382c' } }

/** Drawn by next/og for link previews (wide) and saved cards (tall). */
export default function PredictCard({ answers, theo, tall }) {
  const { phone, swap } = answers
  const dot = tall ? 34 : 30
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: tall ? 'column' : 'row', alignItems: tall ? 'flex-start' : 'center', justifyContent: 'space-between', padding: tall ? 80 : 60, background: INK, color: PAPER, fontFamily: 'Jost' }}>
      <div style={{ display: 'flex', flexDirection: 'column', width: tall ? 920 : 600 }}>
        <div style={{ fontSize: 34, color: QUIET }}>My 2036</div>
        <div style={{ fontFamily: 'Iceberg', fontSize: tall ? 120 : 88, lineHeight: 1.05, color: ACCENT, marginTop: 12 }}>{hoursLine(answers)}</div>
        <div style={{ fontSize: 34, marginTop: 24 }}>{`${swap} minutes a day, instead of my phone.`}</div>
        <div style={{ fontSize: 28, color: QUIET, marginTop: 8 }}>{`If nothing changes: ${phoneLine(phone)}`}</div>
        {tall ? null : <div style={{ fontSize: 34, marginTop: 40 }}>What’s yours? bebetteryou.online</div>}
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', width: tall ? 920 : 440 }}>
        {tall ? <img src={theo} width={460} height={452} alt={c.mine} /> : null}
        <div style={{ display: 'flex', flexWrap: 'wrap-reverse', width: (dot + 8) * 10 + 44, padding: 16, border: `6px solid ${PAPER}`, borderRadius: 48 }}>
          {jar(phone - swap, swap).map((kind, i) => (
            <div key={i} style={{ width: dot, height: dot, margin: 4, borderRadius: dot, ...FILL[kind] }} />
          ))}
        </div>
      </div>
      {tall ? <div style={{ fontSize: 40 }}>What’s yours? bebetteryou.online</div> : null}
    </div>
  )
}
