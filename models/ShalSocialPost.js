import mongoose from 'mongoose'

/** One personal post: what to send to each network, when, and what happened. */
const ShalSocialPostSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    /** { linkedin: { text, comment }, x: { text }, facebook: { text, comment } } — only the chosen networks. */
    posts: { type: mongoose.Schema.Types.Mixed, required: true },
    /** JPEG, base64. */
    image: { type: String, default: '' },
    runAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['pending', 'running', 'done', 'failed'], default: 'pending' },
    /** { linkedin: { ok, url, error, warn } } */
    results: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
)

ShalSocialPostSchema.index({ status: 1, runAt: 1 })

export default mongoose.models.ShalSocialPost || mongoose.model('ShalSocialPost', ShalSocialPostSchema)
