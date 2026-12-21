import { defineEventHandler } from 'h3'
import { isContentPreviewEnabled, loadPreviewPosts } from '../../lib/contentPreview'

export default defineEventHandler(async () => {
  if (isContentPreviewEnabled()) {
    return loadPreviewPosts().map(({ content: _content, ...summary }) => summary)
  }

  const { prisma } = await import('../../lib/prisma')
  const posts = await prisma.post.findMany({
    where: { published: true },
    orderBy: { createdAt: 'desc' }
  })
  return posts
})
