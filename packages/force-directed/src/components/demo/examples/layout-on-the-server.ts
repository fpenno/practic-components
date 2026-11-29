import { forceGraphLayout, forceGraphToJson } from '@practic/force-directed/layout'

const laidOut = forceGraphLayout({
  nodes: [
    { id: 'ada', team: 'compilers' },
    { id: 'grace', team: 'compilers' },
    { id: 'alan', team: 'theory' },
  ],
  links: [
    { source: 'ada', target: 'grace' },
    { source: 'grace', target: 'alan' },
  ],
})

// Plain JSON. Each node keeps your fields, gets x, y and z, and gets a fixed `node#<uuid>` id, with yours in `key`.
console.log(JSON.stringify(forceGraphToJson(laidOut), null, 2))
