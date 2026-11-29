import { schemaPasskeyJson, type PasskeyJson } from '@practic/passkey/protocol'
import { passkeyServer } from '@practic/passkey/server'
import { storageFilesystem } from '@practic/passkey/storage/filesystem'

/** The parts of a Lambda function URL event the endpoint reads. */
export type FunctionUrlEvent = {
  body?: string
  isBase64Encoded?: boolean
  headers: Record<string, string | undefined>
  requestContext: { http: { sourceIp: string } }
}

// a Lambda keeps nothing between calls, and the server keeps everything in its store: here a file on a mounted EFS
const passkey = passkeyServer({ root: storageFilesystem({ path: '/mnt/passkey/passkey.json' }) })

/**
 * Read a request body as JSON, or `undefined` when it is not JSON.
 *
 * @param text - The body as text.
 */
function readBody(text: string): PasskeyJson | undefined {
  try {
    return schemaPasskeyJson.parse(JSON.parse(text))
  } catch {
    return undefined
  }
}

/**
 * The README's Lambda: the passkey endpoint behind a function URL, calling the server with the parsed body.
 *
 * @param event - The function URL's request.
 */
export async function handler(event: FunctionUrlEvent) {
  const body = readBody(event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString() : (event.body ?? ''))
  const { headers } = event
  const answer =
    body === undefined
      ? { status: 400, body: { error: { code: 'invalid-request', message: 'The request body is not JSON.' } }, headers: {} }
      : await passkey.process(body, {
          host: headers.host ?? '',
          origin: headers.origin,
          cookie: headers.cookie,
          authorization: headers.authorization,
          ip: event.requestContext.http.sourceIp,
        })
  // the session cookie a sign-in sets travels in the headers
  return { statusCode: answer.status, headers: { 'Content-Type': 'application/json', ...answer.headers }, body: JSON.stringify(answer.body) }
}
