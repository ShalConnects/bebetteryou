import mongoose from 'mongoose'

/** A short note on the dashboard's Ideas board. */
const IdeaSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    tag: { type: String, default: '' },
    done: { type: Boolean, default: false },
    day: { type: String, default: '' }, // planned post day, "YYYY-MM-DD"
    link: { type: String, default: '' }, // the video's YouTube link once it is up (shows on the site's Videos page)
    scheduled: { type: Boolean, default: false }, // the planned chat's video is made and scheduled in YouTube Studio
    pinned: { type: Boolean, default: false }, // the planned chat is live and its comment pinned
    ignored: { type: Boolean, default: false }, // crossed out: hidden from every list
  },
  { timestamps: true }
)

export default mongoose.models.Idea || mongoose.model('Idea', IdeaSchema)
