import mongoose from 'mongoose'

/** Reminder state for one fable (`fable-3`) or fable Short (`short-14`): its YouTube link and ticked tasks. */
const FableTaskSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    link: { type: String, default: '' },
    done: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
)

export default mongoose.models.FableTask || mongoose.model('FableTask', FableTaskSchema)
