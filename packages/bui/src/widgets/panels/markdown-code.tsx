// the types of the modules imported below are declared in the package's `@types`, which TypeScript loads only when asked
/// <reference types="react-syntax-highlighter" />
import type { CSSProperties } from 'react'
import type { Components } from 'react-markdown'
import SyntaxHighlighter from 'react-syntax-highlighter/dist/esm/prism-light'
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash'
import css from 'react-syntax-highlighter/dist/esm/languages/prism/css'
import diff from 'react-syntax-highlighter/dist/esm/languages/prism/diff'
import js from 'react-syntax-highlighter/dist/esm/languages/prism/javascript'
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json'
import jsx from 'react-syntax-highlighter/dist/esm/languages/prism/jsx'
import ts from 'react-syntax-highlighter/dist/esm/languages/prism/typescript'
import tsx from 'react-syntax-highlighter/dist/esm/languages/prism/tsx'
import { useTheme } from '@/components/app/use-theme'
import { highlightThemes } from './markdown-highlight'

// the PrismLight build highlights only the languages registered here: those a package's docs and READMEs are written in.
// Prism, not highlight.js, since its `tsx` grammar colours JSX tags, as TypeDoc's docs do. It is imported from its own
// module: the package's index also loads the full Prism build, which registers every language in the instance shared
// with this one wherever a bundler keeps it (Vite's dev server), so the same code was coloured differently per host
SyntaxHighlighter.registerLanguage('bash', bash)
SyntaxHighlighter.registerLanguage('sh', bash)
SyntaxHighlighter.registerLanguage('css', css)
SyntaxHighlighter.registerLanguage('diff', diff)
SyntaxHighlighter.registerLanguage('typescript', ts)
SyntaxHighlighter.registerLanguage('ts', ts)
SyntaxHighlighter.registerLanguage('tsx', tsx)
SyntaxHighlighter.registerLanguage('javascript', js)
SyntaxHighlighter.registerLanguage('js', js)
SyntaxHighlighter.registerLanguage('jsx', jsx)
SyntaxHighlighter.registerLanguage('json', json)
// a grammar registers under its own names, whatever name it is given, and Prism's JSON has no `jsonc`, which tsconfig
// examples are fenced with
SyntaxHighlighter.alias('json', 'jsonc')

const codeStyle: CSSProperties = { fontFamily: 'ui-monospace, monospace', fontSize: '0.9em' }

/**
 * Highlights a fenced code block's source in colours that suit the page's light or dark mode (`useTheme`), as the text
 * of the block that holds it.
 *
 * @param props - Code block properties.
 * @param props.language - The fence's language, such as `tsx`; one that is not registered shows as plain text.
 * @param props.source - The code to highlight.
 */
export function MarkdownCodeBlock({ language, source }: { language: string; source: string }) {
  const { theme } = useTheme()

  return (
    <SyntaxHighlighter
      language={language}
      // Visual Studio's light and VS Code's Dark+ colours, close to those of TypeDoc's docs, made to read on the block
      style={highlightThemes[theme === 'dark' ? 'dark' : 'light']}
      PreTag='span'
      codeTagProps={{ style: codeStyle }}
    >
      {source}
    </SyntaxHighlighter>
  )
}

/**
 * `MarkdownContent` components that highlight fenced code blocks with a language (`MarkdownCodeBlock`), such as a
 * README's examples; inline code and fences without one keep the default look. Spread with other overrides to combine
 * them.
 */
export const markdownCodeComponents: Components = {
  code({ className, children }) {
    const language = /language-(\w+)/.exec(className ?? '')?.[1]
    if (!language || typeof children !== 'string') {
      return (
        <code
          className={className}
          style={codeStyle}
        >
          {children}
        </code>
      )
    }
    return (
      <MarkdownCodeBlock
        language={language}
        source={children.replace(/\n$/, '')}
      />
    )
  },
}
