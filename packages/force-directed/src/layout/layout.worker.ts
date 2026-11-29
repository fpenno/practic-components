/// <reference lib="webworker" />

import { forceGraphHandleLayoutMessages } from './worker-protocol'

forceGraphHandleLayoutMessages(self)
