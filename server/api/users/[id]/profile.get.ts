import fs from 'node:fs'
import path from 'node:path'
import { fileTypeFromFile } from 'file-type'
import { db } from '../../../utils/db'
import { user } from '../../../db/schema'
import { eq } from 'drizzle-orm'
import { requireUser } from '../../../utils/session'

export default defineEventHandler(async (event) => {
  const currentUser = requireUser(event)
  const userId = getRouterParam(event, 'id')

  if (!userId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing userId' })
  }

  if (userId !== currentUser.id) {
    throw createError({ statusCode: 404, statusMessage: 'File not found' })
  }

  const [record] = await db.select({ image: user.image }).from(user).where(eq(user.id, userId))

  const imagePath = record?.image?.replaceAll('\\', '/')
  const prefix = `users/${currentUser.id}/images/`
  const imageId = imagePath?.startsWith(prefix) ? imagePath.slice(prefix.length) : ''
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(imageId)) {
    throw createError({ statusCode: 404, statusMessage: 'File not found' })
  }

  const filePath = path.join(
    process.env.UPLOAD_STORAGE_PATH || 'public/images',
    'users',
    currentUser.id,
    'images',
    imageId
  )

  if (!fs.existsSync(filePath)) {
    throw createError({ statusCode: 404, statusMessage: 'File not found' })
  }

  // Files are stored without an extension, so detect the MIME type from the
  // file's magic bytes. Falls back to a generic type if detection fails.
  const detected = await fileTypeFromFile(filePath)
  setHeader(event, 'Content-Type', detected?.mime ?? 'application/octet-stream')

  const fileStream = fs.createReadStream(filePath)

  return sendStream(event, fileStream)
})
