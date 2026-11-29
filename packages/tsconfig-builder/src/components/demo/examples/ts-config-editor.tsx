import { Collapsible } from '@practic/bui'
import { tsConfigGetAnchorId, TsConfigBuilder, tsConfigSections, type TsConfig } from '@practic/tsconfig-builder'
import '@practic/bui/themes/barebones.css'
import { useState } from 'react'

/**
 * The README's quick start: the tsconfig editor on a configuration held in the caller's state, with its preview links.
 */
export function TsConfigEditor() {
  // typed explicitly: inferred from this literal, the state would be too narrow for `setConfig`
  const [config, setConfig] = useState<TsConfig>({ compilerOptions: { strict: true } })

  return (
    <TsConfigBuilder.Root
      config={config}
      setConfig={setConfig}
    >
      <TsConfigBuilder.Output />
      {tsConfigSections.map((section) =>
        section.properties.map((property) => (
          <TsConfigBuilder.Option
            key={property.path}
            path={property.path}
          >
            {/* the id the preview's links scroll to */}
            <TsConfigBuilder.OptionDisclosure id={tsConfigGetAnchorId(property.path)}>
              <Collapsible.Trigger>
                <TsConfigBuilder.OptionLabel />
              </Collapsible.Trigger>
              <Collapsible.Panel>
                <TsConfigBuilder.OptionControl />
                <TsConfigBuilder.OptionReset />
                <TsConfigBuilder.OptionError />
                <TsConfigBuilder.OptionDocs />
              </Collapsible.Panel>
            </TsConfigBuilder.OptionDisclosure>
          </TsConfigBuilder.Option>
        )),
      )}
    </TsConfigBuilder.Root>
  )
}
