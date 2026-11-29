import { Button } from '@/components/base-ui/styled'
import { downloadText } from '@/lib/files'

export type ButtonDownloadProps = Omit<Button.Props, 'onClick' | 'type'> & {
  /** Name suggested for the downloaded file, such as `barebones.css`. */
  fileName: string
  /** File contents. */
  text: string
  /** Media type of the contents, such as `text/css`. */
  mediaType?: string
}

/**
 * Save text as a file through the browser's download flow.
 *
 * @param props - Button props, spread onto the button. `children`: Button label; `Download` by default.
 */
export function ButtonDownload({ fileName, text, mediaType, children = 'Download', ...props }: ButtonDownloadProps) {
  return (
    <Button
      {...props}
      onClick={() => downloadText(fileName, text, mediaType)}
    >
      {children}
    </Button>
  )
}
