import mongoose from 'mongoose'

/** A short note on the dashboard's Ideas board. */
const IdeaSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    tag: { type: String, default: '' },
    done: { type: Boolean, default: false },
    day: { type: String, default: '' }, // planned post day, "YYYY-MM-DD"
  },
  { timestamps: true }
)

export default mongoose.models.Idea || mongoose.model('Idea', IdeaSchema)
