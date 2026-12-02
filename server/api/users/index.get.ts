import { db } from '../../utils/db'
import { user } from '../../db/schema'
import { eq } from 'drizzle-orm'
import { requireUser } from '../../utils/session'

export default defineEventHandler(async (event) => {
  const currentUser = requireUser(event)
  const users = await db
    .select({
      id: user.id,
      email: user.email,
      name: user.name,
      emailVerified: user.emailVerified,
      image: user.image,
    })
    .from(user)
    .where(eq(user.id, currentUser.id))

  const redacted = users.map((u) => {
    return {
      ...u,
      image: u.image != null,
    }
  })

  return redacted
})
