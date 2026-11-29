// the converter without React: reading, checking and writing tsconfig.json from any code, the server's too
export {
  tsConfigGetAnchorId,
  tsConfigParseJson,
  tsConfigToJson,
  tsConfigSections,
  type TsConfig,
  type TsConfigJson,
  type TsConfigSchemaSection,
  type TsConfigSectionJson,
} from '@/components/tsconfig-builder/tsconfig-convert'
export { type SchemaProperty } from '@/components/tsconfig-builder/tsconfig-schema'
