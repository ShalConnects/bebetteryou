import mongoose from 'mongoose'

/** One fable (`fable-3`) fable Short (`short-14`) or Who Wins Short (`whowins-2`): its YouTube link, ticked tasks, uploaded file and cross-post results. */
const FableTaskSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    link: { type: String, default: '' },
    done: { type: mongoose.Schema.Types.Mixed, default: {} },
    videoUrl: { type: String, default: '' },
    posterUrl: { type: String, default: '' },
    results: { type: mongoose.Schema.Types.Mixed, default: [] },
  },
  { timestamps: true }
)

export default mongoose.models.FableTask || mongoose.model('FableTask', FableTaskSchema)
