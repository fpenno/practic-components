import { passkeyServer } from '@practic/passkey/server'

const passkey = passkeyServer()

/**
 * The README's protected route: one of the app's own routes, answered only with a live session, read from the cookie a
 * sign-in set or from a bearer token.
 *
 * @param request - The route's request.
 */
export async function accountRoute(request: Request) {
  const signedIn = await passkey.session({
    cookie: request.headers.get('cookie') ?? undefined,
    authorization: request.headers.get('authorization') ?? undefined,
  })
  if (!signedIn) return Response.json({ error: 'Sign in first.' }, { status: 401 })
  return Response.json({ name: signedIn.passkey.displayName, address: signedIn.passkey.address })
}
