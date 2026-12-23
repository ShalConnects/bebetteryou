import { readFile } from 'fs/promises'
import path from 'path'
import { ImageResponse } from 'next/og'
import PredictCard from '@/components/site/PredictCard'
import { readPrediction, theoFor } from '@/libs/predict'

const file = (...parts) => readFile(path.join(process.cwd(), ...parts))

/** The result as a picture: 1200×630 for link previews, `tall=1` for the 4:5 card people save. */
export async function GET(req) {
  const params = Object.fromEntries(new URL(req.url).searchParams)
  const answers = readPrediction(params)
  if (!answers) return new Response('Not found', { status: 404 })

  const [iceberg, jost, theo] = await Promise.all([
    file('assets/fonts/Iceberg-Regular.ttf'),
    file('assets/fonts/Jost-Regular.woff'),
    file('public', theoFor(answers.habit)),
  ])
  return new ImageResponse(
    <PredictCard answers={answers} theo={`data:image/png;base64,${theo.toString('base64')}`} tall={Boolean(params.tall)} />,
    {
      ...(params.tall ? { width: 1080, height: 1350 } : { width: 1200, height: 630 }),
      fonts: [
        { name: 'Iceberg', data: iceberg },
        { name: 'Jost', data: jost },
      ],
    }
  )
}
