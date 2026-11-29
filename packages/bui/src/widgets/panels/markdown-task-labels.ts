import type { Element, Nodes, Root } from 'hast'
import type { Options } from 'react-markdown'

/**
 * The text a reader sees in a node, leaving out nested lists, which hold tasks of their own.
 *
 * @param node - The node.
 */
const markdownText = (node: Nodes): string => {
  if (node.type === 'text') return node.value
  if (node.type === 'element' && (node.tagName === 'ul' || node.tagName === 'ol')) return ''
  return 'children' in node ? node.children.map(markdownText).join('') : ''
}

/**
 * The checkbox GFM puts at the start of a task-list item: directly in it, or in its first paragraph when the list is
 * loose.
 *
 * @param item - A list item.
 */
const markdownTaskCheckbox = (item: Element) => {
  const [first] = item.children.filter((child) => child.type === 'element')
  const holder = first?.tagName === 'p' ? first : item
  return holder.children.find(
    (child): child is Element => child.type === 'element' && child.tagName === 'input' && child.properties.type === 'checkbox',
  )
}

/**
 * A rehype plugin that names each task-list checkbox after its task, so a screen reader says what is done or still to
 * do: GFM renders `- [x] Write tests` as a checkbox with no label beside the text, which accessibility checks refuse.
 */
export const markdownTaskLabels: NonNullable<Options['rehypePlugins']>[number] = () => (tree: Root) => {
  /**
   * Names the checkboxes in a node and everything inside it.
   *
   * @param node - The node.
   */
  const label = (node: Nodes) => {
    if (node.type === 'element' && node.tagName === 'li') {
      const checkbox = markdownTaskCheckbox(node)
      if (checkbox) checkbox.properties.ariaLabel = markdownText(node).trim()
    }
    if ('children' in node) for (const child of node.children) label(child)
  }
  label(tree)
}
