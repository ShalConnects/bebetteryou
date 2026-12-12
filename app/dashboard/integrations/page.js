import IntegrationsPanel from '@/components/dashboard/IntegrationsPanel'
import PanelButton from '@/components/dashboard/PanelButton'
import PracticeCatalog from '@/components/dashboard/PracticeCatalog'
import ScriptureManager from '@/components/dashboard/ScriptureManager'
import TagManager from '@/components/dashboard/TagManager'
import { DashPage } from '@/components/dashboard/ui'
import { appConfig } from '@/config/app'
import { requireAdminPage } from '@/libs/dashboard-auth'
import { listIntegrationStatus } from '@/libs/integrations/status'
import { listTagsWithUsage } from '@/libs/manage-tag'
import { listScriptureEntries, scriptureThemeOptions } from '@/libs/manage-scripture'
import { asList, readQuotes } from '@/libs/quotes-store'

export const metadata = { title: 'Settings' }
export const dynamic = 'force-dynamic'

const pinNotes = {
  connected: 'Pinterest connected. Set Board ID below if it is still empty, then post from Quotes.',
  token: 'Pinterest token exchange failed. Check app id/secret and redirect URI, then try again.',
  state: 'Pinterest connect was interrupted (bad state). Try Connect again.',
  signin: 'Sign in as admin, then connect Pinterest again.',
}

const ytNotes = {
  connected: 'YouTube connected. You can post Shorts from Quotes.',
  token: 'YouTube token exchange failed. Reconnect and allow every permission Google shows.',
  state: 'YouTube connect was interrupted (bad state). Try Connect again.',
  signin: 'Sign in as admin, then connect YouTube again.',
}

export default async function IntegrationsPage({ searchParams }) {
  await requireAdminPage()
  const params = (await searchParams) || {}
  const [{ social, email }, tags, entries, quotes, themeOptions] = await Promise.all([
    listIntegrationStatus(),
    listTagsWithUsage(),
    listScriptureEntries(),
    readQuotes().then((q) => asList(q).map(({ n, slug, tags, theme }) => ({ n, slug, tags, theme }))),
    scriptureThemeOptions(),
  ])

  let flash = ''
  if (params.pinterest && pinNotes[params.pinterest]) flash = pinNotes[params.pinterest]
  else if (params.pinterest) flash = `Pinterest: ${params.pinterest}`
  else if (params.youtube && ytNotes[params.youtube]) flash = ytNotes[params.youtube]
  else if (params.youtube) flash = `YouTube: ${params.youtube}`
  else if (params.tiktok) flash = `TikTok: ${params.tiktok}`

  return (
    <DashPage
      title="Settings"
      description="Connect social accounts and check email providers. Tokens saved here override env when present."
      actions={[
        <PanelButton key="tags" id="tags" label="Tags" opened={params.panel} wide>
          <p className="text-sm text-muted-foreground">Mood labels and content lanes for Surprise, quotes, blog, and social.</p>
          <TagManager tags={tags} />
        </PanelButton>,
        <PanelButton key="scripture" id="scripture" label="Scripture" opened={params.panel} wide>
          <p className="text-sm text-muted-foreground">
            Passages shown under a card, by the reader&apos;s tradition and the card&apos;s tag theme.
          </p>
          <ScriptureManager entries={entries} quotes={quotes} themeOptions={themeOptions} />
        </PanelButton>,
        appConfig.features.enablePractice ? (
          <PanelButton key="practice" id="practice" label="Practice" opened={params.panel} wide>
            <PracticeCatalog />
          </PanelButton>
        ) : null,
      ]}
    >
      <IntegrationsPanel initialSocial={social} initialEmail={email} flash={flash} />
    </DashPage>
  )
}
