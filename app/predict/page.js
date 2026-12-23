import PredictTool from '@/components/site/PredictTool'
import VideoTile from '@/components/site/VideoTile'
import { Page, PageIntro } from '@/components/site/ui'
import { getUrl } from '@/config/app'
import { predictCopy as c, predictVideo } from '@/config/predict'
import { cardSrc, hoursLine, readPrediction, resultHref } from '@/libs/predict'
import { buildMetadata } from '@/libs/seo'
import { listVideos } from '@/libs/videos'

export async function generateMetadata({ searchParams }) {
  const shared = readPrediction(await searchParams)
  return buildMetadata({
    title: shared ? `My 2036: ${hoursLine(shared)}. What’s yours?` : 'Predict my 2036',
    description: c.sub,
    image: shared && cardSrc(shared),
    // A shared result keeps its own address so its picture shows, but only the page itself is for Google.
    url: getUrl(shared ? resultHref(shared) : '/predict'),
    index: !shared,
  })
}

export default async function PredictPage({ searchParams }) {
  const shared = readPrediction(await searchParams)
  const video = (await listVideos('video')).find((v) => v.title === predictVideo)
  return (
    <Page>
      <PageIntro title={c.title}>{c.sub}</PageIntro>
      <PredictTool shared={shared}>
        {video ? (
          <section className="mt-14 max-w-sm">
            <h2 className="heading-sm mb-5">{c.watch}</h2>
            <VideoTile v={video} i={0} />
          </section>
        ) : null}
      </PredictTool>
    </Page>
  )
}
