import mongoose from 'mongoose'

/** A step on the Milestones page that has been passed (`key` = "yt-views:10000"), and when it was first seen. */
const MilestoneSchema = new mongoose.Schema({ key: { type: String, required: true, unique: true }, at: { type: String, required: true } })

export default mongoose.models.Milestone || mongoose.model('Milestone', MilestoneSchema)
