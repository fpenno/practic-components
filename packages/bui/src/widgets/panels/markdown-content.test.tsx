import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { MarkdownContent } from './markdown-content'

/**
 * The HTML a Markdown text renders to, with values filled into it.
 *
 * @param markdown - The Markdown.
 * @param values - Values for its placeholders.
 */
const render = (markdown: string, values: Record<string, string>) =>
  renderToStaticMarkup(<MarkdownContent values={values}>{markdown}</MarkdownContent>)

describe('MarkdownContent values', () => {
  test('a bare address in the text shows the value as written, with no escapes, and no link made of it', () => {
    const html = render('Server: https://{host}, user {address}', { host: 'mx.example.com', address: 'first.last@example.com' })
    expect(html).toContain('Server: https://mx.example.com, user first.last@example.com')
    expect(html).not.toContain('\\')
    expect(html).not.toContain('<a')
  })

  test("fills a link's address, a table cell and a code span", () => {
    const html = render('[download]({profile})\n\n| a | b |\n| - | - |\n| host | {host} |\n\n`{host}`', {
      profile: '/mail-profile',
      host: 'mx.example.com',
    })
    expect(html).toContain('href="/mail-profile"')
    expect(html).toContain(
      '<td style="padding:0.25rem 0.5rem;border-top:1px solid color-mix(in srgb, currentColor 15%, transparent)">mx.example.com</td>',
    )
    expect(html).toContain('>mx.example.com</code>')
  })

  test('a value that looks like Markdown or HTML shows as written', () => {
    const html = render('Hello {name}', { name: '*Ana* [x](https://evil.example) <b>' })
    expect(html).toContain('Hello *Ana* [x](https://evil.example) &lt;b&gt;')
    expect(html).not.toContain('<em>')
  })

  test('keeps a placeholder with no value, and ignores names inherited from Object', () => {
    expect(render('{missing} {toString}', {})).toContain('{missing} {toString}')
  })
})
