import type { CSSProperties } from 'react'
import Markdown, { type Components, type Options } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { markdownFill } from '@/lib/markdown-fill'
import { markdownTaskLabels } from './markdown-task-labels'

const block: CSSProperties = { margin: '0.5rem 0' }
const code: CSSProperties = { fontFamily: 'ui-monospace, monospace', fontSize: '0.9em' }

// Tailwind's preflight strips Markdown's default spacing, list markers and heading sizes, so they are restored here
const defaultComponents: Components = {
  h1: ({ children }) => <h1 style={{ ...block, fontSize: '1.25rem', fontWeight: 600 }}>{children}</h1>,
  h2: ({ children }) => <h2 style={{ margin: '1rem 0 0.5rem', fontSize: '1.05rem', fontWeight: 600 }}>{children}</h2>,
  h3: ({ children }) => <h3 style={{ margin: '0.75rem 0 0.25rem', fontWeight: 600 }}>{children}</h3>,
  p: ({ children }) => <p style={block}>{children}</p>,
  ul: ({ children }) => <ul style={{ ...block, listStyle: 'disc', paddingLeft: '1.25rem' }}>{children}</ul>,
  ol: ({ children }) => <ol style={{ ...block, listStyle: 'decimal', paddingLeft: '1.25rem' }}>{children}</ol>,
  li: ({ children }) => <li style={{ margin: '0.15rem 0' }}>{children}</li>,
  hr: () => <hr style={{ margin: '0.75rem 0', border: 0, borderTop: '1px solid color-mix(in srgb, currentColor 20%, transparent)' }} />,
  a: ({ href, children }) => (
    <a
      href={href}
      style={{ textDecoration: 'underline', textUnderlineOffset: '2px' }}
    >
      {children}
    </a>
  ),
  code: ({ className, children }) => (
    <code
      className={className}
      style={code}
    >
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre
      style={{
        ...block,
        overflowX: 'auto',
        padding: '0.75rem',
        borderRadius: '0.375rem',
        background: 'color-mix(in srgb, currentColor 6%, transparent)',
      }}
    >
      {children}
    </pre>
  ),
  kbd: ({ children }) => (
    <kbd style={{ ...code, padding: '0 0.3rem', borderRadius: '0.25rem', border: '1px solid color-mix(in srgb, currentColor 30%, transparent)' }}>
      {children}
    </kbd>
  ),
  table: ({ children }) => <table style={{ ...block, borderCollapse: 'collapse' }}>{children}</table>,
  th: ({ children }) => <th style={{ textAlign: 'start', padding: '0.25rem 0.5rem', fontWeight: 600 }}>{children}</th>,
  td: ({ children }) => (
    <td style={{ padding: '0.25rem 0.5rem', borderTop: '1px solid color-mix(in srgb, currentColor 15%, transparent)' }}>{children}</td>
  ),
}

/**
 * Render Markdown, with GitHub's tables and task lists (each checkbox named after its task), styled to read well inside
 * panels and dialogs on any theme.
 *
 * @param props - Markdown properties.
 * @param props.children - Markdown source.
 * @param props.components - Elements to render differently, such as code blocks with syntax highlighting
 * (`markdownCodeComponents`); the rest keep the defaults.
 * @param props.values - Values for the Markdown's `{name}` placeholders, filled once it is parsed, so they show as
 * written (see `markdownFill`).
 * @param props.rehypePlugins - Plugins for the HTML it produces, such as `rehype-raw` to render the raw HTML of a
 * trusted document (a README's `<details>`); without them, raw HTML is left out.
 */
export function MarkdownContent({
  children,
  components,
  values,
  rehypePlugins,
}: {
  children: string
  components?: Components
  values?: Readonly<Record<string, string>>
  rehypePlugins?: Options['rehypePlugins']
}) {
  return (
    <Markdown
      remarkPlugins={values ? [remarkGfm, markdownFill(values)] : [remarkGfm]}
      // the caller's first, so the task lists are named in the tree they leave
      rehypePlugins={[...(rehypePlugins ?? []), markdownTaskLabels]}
      components={{ ...defaultComponents, ...components }}
    >
      {children}
    </Markdown>
  )
}
