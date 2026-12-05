import mongoose from 'mongoose'

const PrefsSchema = new mongoose.Schema(
  {
    quotes: { type: Boolean, default: true },
    blog: { type: Boolean, default: true },
    books: { type: Boolean, default: true },
  },
  { _id: false }
)

const LeadSchema = new mongoose.Schema({
  name: String,
  email: {
    type: String,
    required: true,
  },
  message: String,
  source: {
    type: String,
    default: 'website',
  },
  /** Newsletter only: 'site' signed up on bebetteryou.online (gets every card), 'import' came from a list upload (100-a-day rotation). */
  origin: { type: String, enum: ['site', 'import'] },
  prefs: {
    type: PrefsSchema,
    default: () => ({ quotes: true, blog: true, books: true }),
  },
  unsubscribeToken: String,
  unsubscribedAt: Date,
  welcomeSentAt: Date,
  /** Last quote or digest send attempt (success or fail). Used for 30-day rotation. */
  lastQuoteEmailedAt: Date,
  /** Ephemeral claim id for the in-flight quote batch (prevents concurrent double-send). */
  lastQuoteClaimId: String,
  /** Last blog notify attempt (success or fail). */
  lastBlogEmailedAt: Date,
  lastBlogClaimId: String,
  /** Last book notify attempt (success or fail). */
  lastBookEmailedAt: Date,
  lastBookClaimId: String,
  status: {
    type: String,
    enum: ['new', 'contacted', 'qualified', 'converted', 'lost'],
    default: 'new',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
})

LeadSchema.index({ email: 1, source: 1 }, { unique: true, partialFilterExpression: { source: 'newsletter' } })
LeadSchema.index({ unsubscribeToken: 1 }, { unique: true, sparse: true })
LeadSchema.index({ source: 1, 'prefs.quotes': 1, lastQuoteEmailedAt: 1 })
LeadSchema.index({ source: 1, 'prefs.blog': 1, lastBlogEmailedAt: 1 })
LeadSchema.index({ source: 1, 'prefs.books': 1, lastBookEmailedAt: 1 })

LeadSchema.pre('save', function (next) {
  this.updatedAt = Date.now()
  next()
})

export default mongoose.models.Lead || mongoose.model('Lead', LeadSchema)
