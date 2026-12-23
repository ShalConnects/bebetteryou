import { resolveTelegramKeys } from '@/libs/integrations/credentials'
import { saveIntegration } from '@/libs/integrations/store'
import { getSiteUrl } from '@/libs/site-url'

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
export async function postTelegram({ caption, imageBuffer, chatId: to, buttons }) {
  if (!imageBuffer?.length) throw new Error('Image file missing')
  const keys = await resolveTelegramKeys()
  const { token } = keys
  const chatId = to || keys.chatId
  if (!hasTelegramKeys({ token, chatId })) throw new Error('Telegram not configured')

  const form = new FormData()
  form.append('chat_id', chatId)
  form.append('caption', clipTelegramCaption(caption))
  if (buttons) form.append('reply_markup', JSON.stringify({ inline_keyboard: buttons }))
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
export async function alertTelegram({ caption, imageBuffer, buttons }) {
  const { alertChats } = await resolveTelegramKeys()
  return Promise.allSettled(alertChats.map(({ id }) => postTelegram({ caption, imageBuffer, chatId: id, buttons })))
}

/** A plain text alert to everyone on the alert list. */
export async function alertTelegramText(text) {
  const { alertChats } = await resolveTelegramKeys()
  return Promise.allSettled(alertChats.map(({ id }) => messageTelegram({ chatId: id, text })))
}

/** One Bot API call; returns Telegram's `result` or throws its reason. */
async function botCall(method, body = {}) {
  const { token } = await resolveTelegramKeys()
  if (!token) throw new Error('Telegram not configured')
  const res = await fetch(`${API}/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  })
  const data = await res.json().catch(() => ({}))
  if (!data.ok) throw new Error(data.description || `Telegram ${method} failed`)
  return data.result
}

/** Answer a button tap with a short pop-up, and take the buttons off the card it came from. */
export const answerTelegramTap = (id, text) => botCall('answerCallbackQuery', { callback_query_id: id, text })
export const clearTelegramButtons = (chatId, messageId) =>
  botCall('editMessageReplyMarkup', { chat_id: chatId, message_id: messageId, reply_markup: { inline_keyboard: [] } })

/** The secret Telegram sends with every tap; buttons are off while it is not set. */
export const telegramWebhookSecret = () => (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim()

/** Send the bot's updates (button taps) to our webhook, unless they already go there. */
export async function ensureTelegramWebhook() {
  const url = `${getSiteUrl()}/api/webhook/telegram`
  if (telegramWebhookSecret() && (await botCall('getWebhookInfo')).url !== url) {
    await botCall('setWebhook', { url, secret_token: telegramWebhookSecret() })
  }
}

const saveAlertChats = (alertChats) => saveIntegration('telegram', { extras: { alertChats, alertChatId: '' } })

/** Add the newest person who messaged the bot privately and is not on the list yet (they send it "hi" first). */
export async function linkTelegramAlerts() {
  const { token, alertChats } = await resolveTelegramKeys()
  if (!token) throw new Error('Telegram not configured')
  await botCall('deleteWebhook').catch(() => {}) // getUpdates only works while no webhook is set; the next trend draft sets it again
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
