import mongoose from 'mongoose'

/** ShalConnects Today, one row per Bangladesh date: headlines, gym check-in `{ note, at }`, Learn lessons and Lab progress. */
const ShalDaySchema = new mongoose.Schema(
  {
    date: { type: String, required: true, unique: true },
    news: { type: mongoose.Schema.Types.Mixed, default: undefined },
    newsAt: Date,
    gym: { type: mongoose.Schema.Types.Mixed, default: undefined },
    /** Find work: today's lead hunt done `{ at }`. */
    work: { type: mongoose.Schema.Types.Mixed, default: undefined },
    /** `[{ topic, title, paragraphs, game, source: { title, url }, learned }]` */
    lessons: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    /** Motivation Lab: lesson ids learned this day, and `test:<level>` for a passed level test. */
    lab: { type: [String], default: undefined },
  },
  { timestamps: true }
)

export default mongoose.models.ShalDay || mongoose.model('ShalDay', ShalDaySchema)
