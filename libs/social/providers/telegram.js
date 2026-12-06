import { resolveTelegramKeys } from '@/libs/integrations/credentials'
import { saveIntegration } from '@/libs/integrations/store'

/** Telegram channel post via Bot API. Uploads the JPEG (works on localhost). */
const API = 'https://api.telegram.org'
const CAPTION_MAX = 1024

/** Sync env-only (tests). Prefer resolveTelegramKeys() at runtime. */
export function telegramKeys() {
  return {
    token: process.env.TELEGRAM_BOT_TOKEN,
    chatId: process.env.TELEGRAM_CHAT_ID,
  }
}

export function hasTelegramKeys(keys) {
  const k = keys || telegramKeys()
  return Boolean(k.token && k.chatId)
}

export function clipTelegramCaption(text, max = CAPTION_MAX) {
  const s = String(text || '').trim()
  if (s.length <= max) return s
  return `${s.slice(0, max - 1).trimEnd()}…`
}

function messageUrl(chat, messageId) {
  if (!messageId) return null
  const username = chat?.username
  if (username) return `https://t.me/${username}/${messageId}`
  const id = String(chat?.id || '')
  // Private/supergroup channels: strip -100 prefix for t.me/c/ links
  if (id.startsWith('-100')) {
    return `https://t.me/c/${id.slice(4)}/${messageId}`
  }
  return null
}

/** Post quote JPEG + caption to the Telegram channel (bot must be channel admin), or to one private `chatId`. */
export async function postTelegram({ caption, imageBuffer, chatId: to }) {
  if (!imageBuffer?.length) throw new Error('Image file missing')
  const keys = await resolveTelegramKeys()
  const { token } = keys
  const chatId = to || keys.chatId
  if (!hasTelegramKeys({ token, chatId })) throw new Error('Telegram not configured')

  const form = new FormData()
  form.append('chat_id', chatId)
  form.append('caption', clipTelegramCaption(caption))
  form.append('photo', new Blob([new Uint8Array(imageBuffer)], { type: 'image/jpeg' }), 'quote.jpg')

  const res = await fetch(`${API}/bot${token}/sendPhoto`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(30000),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.ok || !data.result?.message_id) {
    throw new Error(data.description || data.error || 'Telegram sendPhoto failed')
  }

  const msg = data.result
  return {
    id: String(msg.message_id),
    url: messageUrl(msg.chat, msg.message_id),
  }
}

/** A plain text message to one private chat (alerts without a picture). */
export async function messageTelegram({ text, chatId }) {
  const { token } = await resolveTelegramKeys()
  if (!token || !chatId) throw new Error('Telegram not configured')
  const res = await fetch(`${API}/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: text.slice(0, 4096), disable_web_page_preview: true }),
    signal: AbortSignal.timeout(15000),
  })
  const data = await res.json().catch(() => ({}))
  if (!data.ok) throw new Error(data.description || 'Telegram sendMessage failed')
  return data.result
}

/** Send a dashboard alert to everyone on the alert list; one failing does not stop the rest. */
export async function alertTelegram({ caption, imageBuffer }) {
  const { alertChats } = await resolveTelegramKeys()
  return Promise.allSettled(alertChats.map(({ id }) => postTelegram({ caption, imageBuffer, chatId: id })))
}

const saveAlertChats = (alertChats) => saveIntegration('telegram', { extras: { alertChats, alertChatId: '' } })

/** Add the newest person who messaged the bot privately and is not on the list yet (they send it "hi" first). */
export async function linkTelegramAlerts() {
  const { token, alertChats } = await resolveTelegramKeys()
  if (!token) throw new Error('Telegram not configured')
  const data = await fetch(`${API}/bot${token}/getUpdates`, { signal: AbortSignal.timeout(15000) }).then((r) => r.json())
  const chat = (data.result || [])
    .map((u) => u.message?.chat)
    .filter((c) => c?.type === 'private' && !alertChats.some((a) => a.id === String(c.id)))
    .at(-1)
  if (!chat) throw new Error('Ask them to send @BeBetterYouBot a message in Telegram first, then try again')
  const added = { id: String(chat.id), name: chat.first_name || chat.username || 'someone' }
  await saveAlertChats([...alertChats, added])
  return { name: added.name, alerts: [...alertChats, added] }
}

/** Take one chat off the alert list. */
export async function unlinkTelegramAlert(id) {
  const { alertChats } = await resolveTelegramKeys()
  const alerts = alertChats.filter((a) => a.id !== String(id))
  await saveAlertChats(alerts)
  return { alerts }
}
