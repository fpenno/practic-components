import type { ForceGraphCoords3DRes, ForceGraphLink3D, ForceGraphNode3D } from './coords'
import { forceGraphToJson, type ForceGraphLinkEnds } from './json'
import { forceGraphLayout, type ForceGraphLayoutOptions } from './layout'

/** The forces a layout can tune, as the layout options take them. */
export type ForceGraphLayoutForceOptions = NonNullable<ForceGraphLayoutOptions['forces']>

/**
 * What a layout run in a worker accepts: {@link ForceGraphLayoutOptions} without the callbacks, which cannot be posted
 * to a worker. For the same reason, forces take their values but not per-link or per-node functions. `linkEnds`
 * chooses how the returned JSON names link ends, as in {@link forceGraphToJson}.
 */
export type ForceGraphLayoutWorkerOptions<
  Node extends ForceGraphNode3D = ForceGraphNode3D,
  Link extends ForceGraphLink3D<Node> = ForceGraphLink3D<Node>,
> = Omit<ForceGraphLayoutOptions<Node, Link>, 'onProgress' | 'signal' | 'forces'> & {
  forces?: { [Force in keyof ForceGraphLayoutForceOptions]?: Exclude<ForceGraphLayoutForceOptions[Force], (...args: never[]) => unknown> }
  linkEnds?: ForceGraphLinkEnds
}

/** A request posted to a layout worker; its `id` tags the responses that answer it. */
export type ForceGraphLayoutRequest = { id: number; options: ForceGraphLayoutWorkerOptions }

/** A layout worker's answer to one request: progress while it runs, then the graph as JSON, or why it failed. */
export type ForceGraphLayoutResponse =
  | { id: number; type: 'progress'; percent: number }
  | { id: number; type: 'complete'; graph: ForceGraphCoords3DRes }
  | { id: number; type: 'error'; message: string }

/**
 * What the handler needs from a worker's global scope: to hear requests and post responses. A browser's `self` fits,
 * as do the scopes of other runtimes' workers.
 */
export type ForceGraphLayoutWorkerScope = {
  addEventListener: (type: 'message', listener: (event: MessageEvent<ForceGraphLayoutRequest>) => void) => void
  postMessage: (message: ForceGraphLayoutResponse) => void
}

/**
 * Answer layout requests in a worker: lay out each graph, report its progress whenever the whole percentage changes,
 * and post the result as JSON, or the error that stopped it. A worker file needs only this call, so callers can host the
 * layout in a worker of their own and talk to it with {@link forceGraphLayoutInWorker}.
 *
 * @param scope - The worker's global scope, `self`.
 */
export function forceGraphHandleLayoutMessages(scope: ForceGraphLayoutWorkerScope) {
  scope.addEventListener('message', (event: MessageEvent<ForceGraphLayoutRequest>) => {
    const { id, options } = event.data
    const { linkEnds = 'id', ...layoutOptions } = options
    let lastPercent = -1

    try {
      const result = forceGraphLayout({
        ...layoutOptions,
        onProgress: ({ percent }) => {
          if (percent === lastPercent) return
          lastPercent = percent
          scope.postMessage({ id, type: 'progress', percent } satisfies ForceGraphLayoutResponse)
        },
      })
      scope.postMessage({ id, type: 'complete', graph: forceGraphToJson(result, { linkEnds }) } satisfies ForceGraphLayoutResponse)
    } catch (error) {
      scope.postMessage({ id, type: 'error', message: error instanceof Error ? error.message : String(error) } satisfies ForceGraphLayoutResponse)
    }
  })
}

let nextRequestId = 0

/**
 * The error an aborted layout rejects with: the signal's reason when it is an error, as the default `AbortError` is,
 * or an `AbortError` otherwise.
 *
 * @param signal - Aborted signal.
 */
function getAbortError(signal: AbortSignal): Error {
  return signal.reason instanceof Error ? signal.reason : new DOMException('The layout was aborted.', 'AbortError')
}

/**
 * Lay out a graph in a worker answering with {@link forceGraphHandleLayoutMessages}, such as the one
 * `forceGraphCreateLayoutWorker` starts, so the page stays responsive. Requests to the same worker run one after
 * another. Aborting rejects at once and ignores the worker's late answer; terminate the worker to stop its work too.
 *
 * @param worker - Worker that lays out the graph.
 * @param options - What to lay out and how.
 * @param handlers - Optional progress and cancellation.
 * @param handlers.onProgress - Receives the whole percentage each time it changes.
 * @param handlers.signal - Rejects the call with the signal's reason when aborted.
 * @returns The laid-out graph as JSON.
 */
export function forceGraphLayoutInWorker<Node extends ForceGraphNode3D, Link extends ForceGraphLink3D<Node>>(
  worker: Worker,
  options: ForceGraphLayoutWorkerOptions<Node, Link> & { nodes: Node[] },
  handlers?: { onProgress?: (percent: number) => void; signal?: AbortSignal },
): Promise<ForceGraphCoords3DRes<Node, Link>>
export function forceGraphLayoutInWorker(
  worker: Worker,
  options?: ForceGraphLayoutWorkerOptions,
  handlers?: { onProgress?: (percent: number) => void; signal?: AbortSignal },
): Promise<ForceGraphCoords3DRes>
export function forceGraphLayoutInWorker(
  worker: Worker,
  options: ForceGraphLayoutWorkerOptions = {},
  { onProgress, signal }: { onProgress?: (percent: number) => void; signal?: AbortSignal } = {},
): Promise<ForceGraphCoords3DRes> {
  const id = nextRequestId++

  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(getAbortError(signal))
    const controller = new AbortController()

    worker.addEventListener(
      'message',
      (event: MessageEvent<ForceGraphLayoutResponse>) => {
        const response = event.data
        if (response.id !== id) return
        if (response.type === 'progress') return onProgress?.(response.percent)
        controller.abort()
        if (response.type === 'complete') resolve(response.graph)
        else reject(new Error(response.message))
      },
      { signal: controller.signal },
    )
    signal?.addEventListener(
      'abort',
      () => {
        controller.abort()
        reject(getAbortError(signal))
      },
      { signal: controller.signal },
    )

    worker.postMessage({ id, options } satisfies ForceGraphLayoutRequest)
  })
}
