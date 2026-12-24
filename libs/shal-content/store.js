import { connectDB } from '@/libs/mongo'
import ShalVideo from '@/models/ShalVideo'
import { STAGES, VIDEO_TASKS } from './plan'

const bad = (message) => Object.assign(new Error(message), { status: 400 })
const text = (value, max) => String(value || '').trim().slice(0, max)

const publicVideo = ({ _id, title, publishAt, stage, link, description, tags, comment, done }) => ({
  id: String(_id),
  title,
  publishAt: publishAt ? new Date(publishAt).toISOString() : null,
  stage,
  link,
  description,
  tags,
  comment,
  done: done || {},
})

/** Every video, undated first, then newest date first. */
export async function listVideos() {
  await connectDB()
  const rows = (await ShalVideo.find().sort({ publishAt: -1 }).lean()).map(publicVideo)
  return [...rows.filter((v) => !v.publishAt), ...rows.filter((v) => v.publishAt)]
}

/** Adds a video, or updates the one with `id`. The limits are YouTube's. */
export async function saveVideo({ id, publishAt, stage, done, ...body }) {
  const fields = {
    title: text(body.title, 100),
    link: text(body.link, 300),
    description: text(body.description, 5000),
    tags: text(body.tags, 500),
    comment: text(body.comment, 5000),
    stage,
    publishAt: publishAt ? new Date(publishAt) : null,
    done: Object.fromEntries(Object.keys(VIDEO_TASKS).map((k) => [k, Boolean(done?.[k])])),
  }
  if (!fields.title) throw bad('Give the video a title.')
  if (!STAGES[stage]) throw bad('Unknown stage')
  if (fields.publishAt && Number.isNaN(fields.publishAt.getTime())) throw bad('That date is not valid.')
  if (stage === 'scheduled' && !fields.publishAt) throw bad('Pick the date it is scheduled for.')
  if (fields.link && !/^https:\/\//.test(fields.link)) throw bad('The link must start with https://')
  await connectDB()
  const doc = id ? await ShalVideo.findByIdAndUpdate(id, { $set: fields }, { new: true }).lean() : await ShalVideo.create(fields)
  if (!doc) throw bad('That video was removed.')
  return publicVideo(doc)
}

export async function deleteVideo(id) {
  await connectDB()
  await ShalVideo.deleteOne({ _id: id })
}
