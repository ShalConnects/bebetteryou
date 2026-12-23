/**
 * Puts a YT chat back on the calendar as scheduled (for one you crossed out before "Scheduled in YouTube" existed):
 *   npm run yt-chat-restore -- "level up" 2026-12-23
 * Finds the newest YT idea whose text contains the first words (crossed-out ones too), un-hides it and marks it planned for that
 * day and scheduled. With no match it adds a Morning Grind chat called "Level Up Your Life".
 */
import mongoose from 'mongoose'
import { ytTrends } from '../config/yt-trends.js'
import { mongoUri } from '../libs/mongo-uri.js'
import Idea from '../models/Idea.js'

const [match = 'level up', day = ''] = process.argv.slice(2)
if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error('Give the post day, e.g. npm run yt-chat-restore -- "level up" 2026-12-23')
const uri = mongoUri()
if (!uri) throw new Error('MONGODB_URI is needed')
await mongoose.connect(uri)

const plan = { day, done: true, scheduled: true, ignored: false }
const found = (await Idea.find({ tag: ytTrends.tag, text: new RegExp(match, 'i') }).sort({ createdAt: -1 }).limit(1))[0]
const idea = found
  ? await Idea.findByIdAndUpdate(found._id, plan, { new: true })
  : await Idea.create({
      tag: ytTrends.tag,
      text: 'series: morning\ntitle: Level Up Your Life\nlesson: growth hurts / drink water\nask: what is your morning struggle',
      ...plan,
    })
console.log(`${found ? 'Restored' : 'Added'}: ${idea.text.split('\n')[0]} → ${day} 11 pm, scheduled`)
await mongoose.disconnect()
