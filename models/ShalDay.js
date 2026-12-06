import mongoose from 'mongoose'

/** ShalConnects Today, one row per Bangladesh date: headlines, gym check-in `{ note, at }` and Learn lessons. */
const ShalDaySchema = new mongoose.Schema(
  {
    date: { type: String, required: true, unique: true },
    news: { type: mongoose.Schema.Types.Mixed, default: undefined },
    newsAt: Date,
    gym: { type: mongoose.Schema.Types.Mixed, default: undefined },
    /** Posts from people looking for a developer: `[{ title, link, date, source }]`. */
    leads: { type: mongoose.Schema.Types.Mixed, default: undefined },
    leadsAt: Date,
    /** `[{ topic, title, paragraphs, game, source: { title, url }, learned }]` */
    lessons: { type: [mongoose.Schema.Types.Mixed], default: undefined },
  },
  { timestamps: true }
)

export default mongoose.models.ShalDay || mongoose.model('ShalDay', ShalDaySchema)
