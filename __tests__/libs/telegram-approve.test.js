import { handleTrendTap } from '@/libs/trends/telegram-approve'
import { updateTrend } from '@/libs/trends/run'
import { readTrends } from '@/libs/trends/store'
import { answerTelegramTap, clearTelegramButtons, messageTelegram } from '@/libs/social/providers/telegram'

jest.mock('@/libs/integrations/credentials', () => ({
  resolveTelegramKeys: async () => ({ alertChats: [{ id: '1', name: 'Sal' }, { id: '2', name: 'Lucy' }] }),
}))
jest.mock('@/libs/social/providers/telegram', () => ({
  answerTelegramTap: jest.fn(),
  clearTelegramButtons: jest.fn(),
  messageTelegram: jest.fn(),
}))
jest.mock('@/libs/trends/run', () => ({ updateTrend: jest.fn() }))
jest.mock('@/libs/trends/store', () => ({ readTrends: jest.fn() }))

const tap = (chat = 1, data = 'trend:approve:2027-01-01') => ({ id: 't', message: { chat: { id: chat }, message_id: 9 }, data })

beforeEach(() => {
  jest.resetAllMocks()
  readTrends.mockResolvedValue([{ status: 'draft', topic: 'New Year' }])
  updateTrend.mockResolvedValue({ status: 'approved' })
})

describe('handleTrendTap', () => {
  it('approves, clears the buttons and tells the other person who did it', async () => {
    await handleTrendTap(tap())
    expect(updateTrend).toHaveBeenCalledWith({ date: '2027-01-01', action: 'approve' })
    expect(clearTelegramButtons).toHaveBeenCalledWith('1', 9)
    expect(messageTelegram).toHaveBeenCalledTimes(1)
    expect(messageTelegram).toHaveBeenCalledWith({ chatId: '2', text: "Sal approved today's trend: New Year. It posts at 11 pm." })
  })

  it('ignores a chat that is not on the alert list', async () => {
    await handleTrendTap(tap(99))
    expect(updateTrend).not.toHaveBeenCalled()
    expect(answerTelegramTap).toHaveBeenCalledWith('t', 'Not available')
  })

  it('lets the first decision win', async () => {
    readTrends.mockResolvedValue([{ status: 'approved', topic: 'New Year' }])
    await handleTrendTap(tap(2, 'trend:skip:2027-01-01'))
    expect(updateTrend).not.toHaveBeenCalled()
    expect(messageTelegram).not.toHaveBeenCalled()
    expect(answerTelegramTap).toHaveBeenCalledWith('t', 'Already approved')
  })
})
