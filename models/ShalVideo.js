import mongoose from 'mongoose'
import { STAGES } from '@/libs/shal-content/plan'

/** One ShalConnects YouTube video: when it goes live, how far along it is, and the text to paste on YouTube. */
const ShalVideoSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    /** Null until a day is picked. */
    publishAt: { type: Date, default: null },
    stage: { type: String, enum: Object.keys(STAGES), default: 'script' },
    link: { type: String, default: '' },
    description: { type: String, default: '' },
    tags: { type: String, default: '' },
    comment: { type: String, default: '' },
    /** { description: true, comment: true } — go-live ticks. */
    done: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
)

export default mongoose.models.ShalVideo || mongoose.model('ShalVideo', ShalVideoSchema)
