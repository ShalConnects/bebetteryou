import lab from '@/data/motivation-lab.json'
import { labIds } from '@/libs/lab-plan'
import { logError } from '@/libs/logger'
import { connectDB } from '@/libs/mongo'
import { bdDate, streak } from '@/libs/shal-today'
import ShalDay from '@/models/ShalDay'

const empty = { done: [], streak: 0, today: false }

/** What is learned (lesson ids and `test:<level>`), the streak in days, and whether today already counts. */
export async function readLab(date = bdDate()) {
  try {
    await connectDB()
    const rows = await ShalDay.find({ 'lab.0': { $exists: true } }, { date: 1, lab: 1 }).lean()
    return { done: [...new Set(rows.flatMap((r) => r.lab))], streak: streak(rows.map((r) => r.date), date), today: rows.some((r) => r.date === date) }
  } catch (error) {
    logError('Lab progress', error)
    return empty
  }
}

/** Marks an id learned today, or with `off` takes it back everywhere. Returns the new state. */
export async function markLab(id, off = false, date = bdDate()) {
  if (!labIds(lab.levels).has(id)) throw new Error('Unknown lesson')
  await connectDB()
  await (off ? ShalDay.updateMany({ lab: id }, { $pull: { lab: id } }) : ShalDay.updateOne({ date }, { $addToSet: { lab: id } }, { upsert: true }))
  return readLab(date)
}
