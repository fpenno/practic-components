import type { ComponentProps, CSSProperties } from 'react'

// inline, like the header it sits in, so it looks the same in any app whether or not its CSS tooling sees this package
const linkStyle: CSSProperties = { color: 'inherit', textDecoration: 'none', whiteSpace: 'nowrap', fontSize: '0.875rem', fontWeight: 500 }

/**
 * The link from a package's demo to its API docs, for `AppHeader`'s `actions`. The shared dev server and site build
 * serve the docs at `docs/` beside the demo, and the link is relative so it follows the demo wherever it is deployed.
 * It says "Docs" unless given children.
 *
 * @param props - Anchor props, spread onto the link. `href`: Where the docs are, `docs/` unless given. `children`: The
 * link's text, "Docs" unless given. `style`: Merged over the link's own style.
 */
export function AppDocsLink({ href = 'docs/', children = 'Docs', style, ...props }: ComponentProps<'a'>) {
  return (
    <a
      {...props}
      href={href}
      style={{ ...linkStyle, ...style }}
    >
      {children}
    </a>
  )
}
