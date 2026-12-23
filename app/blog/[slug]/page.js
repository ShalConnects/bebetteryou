import { notFound } from 'next/navigation'
import BlogArticle from '@/components/site/BlogArticle'
import JsonLd from '@/components/site/JsonLd'
import { Page } from '@/components/site/ui'
import { appConfig, getUrl } from '@/config/app'
import { getPost, listPosts, postQuotes, postTag, relatedPosts } from '@/libs/blog'
import { postHref } from '@/libs/blog-url'
import { relatedForPost } from '@/libs/related'
import { buildMetadata, noIndex, postJsonLd } from '@/libs/seo'
import { longVideoId } from '@/libs/videos'

/** Hourly, so a post dated ahead opens on its day without a deploy. */
export const revalidate = 3600

export function generateStaticParams() {
  return listPosts().map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }) {
  if (!appConfig.features.enableBlog) return noIndex
  const { slug } = await params
  const post = getPost(slug)
  if (!post) return buildMetadata({ title: 'Post' })
  const url = getUrl(postHref(post.slug))
  return buildMetadata({
    title: post.title,
    description: post.description,
    url,
    image: post.image,
  })
}

export default async function PostPage({ params }) {
  if (!appConfig.features.enableBlog) notFound()
  const { slug } = await params
  const post = getPost(slug)
  if (!post) notFound()

  const tag = postTag(post)
  const quotes = await postQuotes(post)
  const books = appConfig.features.enableBooks ? relatedForPost(post).books : []
  const videoId = post.video ? await longVideoId(post.video) : null
  const url = getUrl(postHref(post.slug))

  return (
    <Page>
      <BlogArticle
        post={post}
        quotes={quotes}
        related={relatedPosts(post)}
        books={books}
        tag={tag}
        videoId={videoId}
      />
      <JsonLd data={postJsonLd(post, url, videoId)} />
    </Page>
  )
}
