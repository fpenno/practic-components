import type { Nodes, Root } from 'mdast'
import type { Options } from 'react-markdown'

/** A `{name}` placeholder. */
const markdownPlaceholder = /\{(\w+)\}/g

/**
 * A text with its placeholders filled; one with no value stays as it is, so a missing value shows rather than vanishes.
 *
 * @param text - The text.
 * @param values - The value of each placeholder, by name.
 */
const markdownFillText = (text: string, values: Readonly<Record<string, string>>) =>
  text.replace(markdownPlaceholder, (placeholder, name: string) => (Object.hasOwn(values, name) ? (values[name] ?? placeholder) : placeholder))

/**
 * A remark plugin that fills a Markdown text's `{name}` placeholders with values once it is parsed: in its text, code,
 * and the addresses and titles of its links and images. The values never pass through the Markdown parser, so they
 * show as written, need no escaping, and can't add links, emphasis or headings; GFM's links found in bare text
 * (`https://…`, addresses) are found before the values arrive, so a value doesn't become one either.
 *
 * @param values - The value of each placeholder, by name.
 * @returns The plugin, for `react-markdown`'s `remarkPlugins` (as `MarkdownContent`'s `values` uses it).
 */
export function markdownFill(values: Readonly<Record<string, string>>): NonNullable<Options['remarkPlugins']>[number] {
  /**
   * Fills a node and everything inside it.
   *
   * @param node - The node.
   */
  const fill = (node: Nodes) => {
    if (node.type === 'text' || node.type === 'inlineCode' || node.type === 'code') node.value = markdownFillText(node.value, values)
    if (node.type === 'link' || node.type === 'image' || node.type === 'definition') {
      node.url = markdownFillText(node.url, values)
      if (node.title) node.title = markdownFillText(node.title, values)
    }
    if ('children' in node) for (const child of node.children) fill(child)
  }
  return () => (tree: Root) => fill(tree)
}
