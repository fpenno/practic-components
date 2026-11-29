import { describe, expect, test } from 'bun:test'
import { renderToString } from 'react-dom/server'
import { MarkdownContent } from './markdown-content'

/**
 * The accessible names of the checkboxes `MarkdownContent` renders for a Markdown text.
 *
 * @param markdown - The text.
 */
const checkboxNames = (markdown: string) =>
  [...renderToString(<MarkdownContent>{markdown}</MarkdownContent>).matchAll(/<input[^>]*>/g)].map(
    ([input]) => /aria-label="([^"]*)"/.exec(input)?.[1],
  )

describe('task-list checkboxes', () => {
  test('are named after their task, in a tight list', () => {
    expect(checkboxNames('- [x] Write tests\n- [ ] Ship **it**\n')).toEqual(['Write tests', 'Ship it'])
  })

  test('are named after their task in a loose list, whose items hold paragraphs', () => {
    expect(checkboxNames('- [x] Write tests\n\n- [ ] Ship it\n')).toEqual(['Write tests', 'Ship it'])
  })

  test("leave a nested task's text out of their own name", () => {
    expect(checkboxNames('- [ ] Release\n  - [x] Changelog\n')).toEqual(['Release', 'Changelog'])
  })
})
