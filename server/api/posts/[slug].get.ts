import { defineEventHandler, createError, getRouterParam } from 'h3'
import { isContentPreviewEnabled, loadPreviewPosts } from '../../lib/contentPreview'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')

  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Slug is required'
    })
  }

  if (isContentPreviewEnabled()) {
    const post = loadPreviewPosts().find((p) => p.slug === slug)
    if (!post) {
      throw createError({ statusCode: 404, statusMessage: 'Post not found' })
    }
    return post
  }

  const { prisma } = await import('../../lib/prisma')
  const post = await prisma.post.findUnique({
    where: { slug }
  })

  if (!post || !post.published) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Post not found'
    })
  }

  return post
})
