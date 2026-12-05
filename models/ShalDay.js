import mongoose from 'mongoose'

/** ShalConnects Today, one row per Bangladesh date: the day's headlines and gym check-in `{ note, at }`. */
const ShalDaySchema = new mongoose.Schema(
  {
    date: { type: String, required: true, unique: true },
    news: { type: mongoose.Schema.Types.Mixed, default: undefined },
    newsAt: Date,
    gym: { type: mongoose.Schema.Types.Mixed, default: undefined },
  },
  { timestamps: true }
)

export default mongoose.models.ShalDay || mongoose.model('ShalDay', ShalDaySchema)
