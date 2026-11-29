import ForceGraphLayoutWorker from './layout.worker?worker&inline'

/**
 * Start a web worker that lays out graphs, for {@link "layout/worker-protocol"!forceGraphLayoutInWorker}. It is bundled inline, so it needs no
 * worker file or bundler setup in the app using it. Terminate it once its layouts are done.
 */
export function forceGraphCreateLayoutWorker(): Worker {
  return new ForceGraphLayoutWorker()
}
