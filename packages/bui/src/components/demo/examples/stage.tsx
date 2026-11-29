import { SafeArea } from '@practic/bui/app'
import { PanelSection, PanelSettings } from '@practic/bui/widgets'

/**
 * The README's `SafeArea` example: a settings panel floating over full-bleed content, below the header.
 */
export function Stage() {
  return (
    <div className='stage'>
      {/* full-bleed content, such as a map or a WebGL scene */}
      <canvas style={{ width: '100%', height: '100%' }} />
      <SafeArea placement='top-right'>
        <PanelSettings label='Settings'>
          <PanelSection title='View'>Options for the content behind.</PanelSection>
        </PanelSettings>
      </SafeArea>
    </div>
  )
}
