import crypto from 'crypto'

/**
 * Encrypts saved login tokens in the database (AES-256-GCM). Needs INTEGRATIONS_ENCRYPTION_KEY;
 * with no key set, values stay as they are, so nothing breaks until the key is added.
 */
const PREFIX = 'enc1:'
const keyOf = () => {
  const raw = String(process.env.INTEGRATIONS_ENCRYPTION_KEY || '').trim()
  return raw ? crypto.createHash('sha256').update(raw).digest() : null
}

export const encryptionOn = () => Boolean(keyOf())
export const isEncrypted = (value) => typeof value === 'string' && value.startsWith(PREFIX)

export function encryptText(text) {
  const key = keyOf()
  if (!key || !text || isEncrypted(text)) return text
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const body = Buffer.concat([cipher.update(String(text), 'utf8'), cipher.final()])
  return PREFIX + Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64')
}

export function decryptText(text) {
  if (!isEncrypted(text)) return text
  const key = keyOf()
  if (!key) throw new Error('INTEGRATIONS_ENCRYPTION_KEY is missing, so saved logins cannot be read')
  const raw = Buffer.from(text.slice(PREFIX.length), 'base64')
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12))
  decipher.setAuthTag(raw.subarray(12, 28))
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8')
}

/** Tokens and the extras (X secrets, Page tokens…) are sealed; error/status fields stay readable. */
export function sealDoc(doc) {
  if (!encryptionOn()) return doc
  return {
    ...doc,
    accessToken: encryptText(doc.accessToken),
    refreshToken: encryptText(doc.refreshToken),
    extras: { _enc: encryptText(JSON.stringify(doc.extras || {})) },
  }
}

export function openDoc(doc) {
  if (!doc) return doc
  const extras = doc.extras?._enc ? JSON.parse(decryptText(doc.extras._enc)) : doc.extras || {}
  return { ...doc, accessToken: decryptText(doc.accessToken || ''), refreshToken: decryptText(doc.refreshToken || ''), extras }
}

export const needsSealing = (doc) =>
  encryptionOn() && Boolean(doc) && !doc.extras?._enc && (Boolean(doc.accessToken) || Boolean(doc.refreshToken) || Object.keys(doc.extras || {}).length > 0)
