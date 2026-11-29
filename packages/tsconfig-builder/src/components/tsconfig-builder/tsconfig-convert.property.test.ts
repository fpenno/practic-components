import { describe, expect, test } from 'bun:test'
import fc from 'fast-check'
import { tsConfigParseJson, tsConfigSections, tsConfigToJson } from './tsconfig-convert'
import { schemaJsonValue } from './tsconfig-schema'

// the compiler options the schema types as booleans, kept where TypeScript accepts both values on their own (it refuses
// the ones it deprecated), so any mix of them is a valid tsconfig.json
const compilerOptions = tsConfigSections.find((section) => section.path === 'compilerOptions')?.properties ?? []
const booleans = compilerOptions
  .filter((property) => property.typeDefinition === 'boolean | null')
  .map((property) => property.path.slice('compilerOptions.'.length))
  .filter((name) => [true, false].every((value) => tsConfigParseJson({ compilerOptions: { [name]: value } }).errors.length === 0))

/** Any mix of valid boolean compiler options, each set or left out. */
const booleanOptions = fc.dictionary(fc.constantFrom(...booleans), fc.boolean(), { maxKeys: 12 })

/** Any JSON a hand-edited file may hold, as the package types it. */
const anyJson = fc.jsonValue().map((value) => schemaJsonValue.parse(value))

describe('tsConfigParseJson and tsConfigToJson, for every generated input', () => {
  test('a valid set of options parses with no errors and is written back as it was', () => {
    expect(booleans.length).toBeGreaterThan(30)
    fc.assert(
      fc.property(booleanOptions, (options) => {
        const { config, errors } = tsConfigParseJson({ compilerOptions: options })
        expect(errors).toEqual([])
        // a section with nothing set is left out of the file, as the builder writes it
        expect(tsConfigToJson(config)).toEqual(Object.keys(options).length > 0 ? { compilerOptions: options } : {})
      }),
    )
  })

  test('any value for any option is answered with errors or a config, never a throw', () => {
    const names = compilerOptions.map((property) => property.path.slice('compilerOptions.'.length))
    fc.assert(
      fc.property(fc.constantFrom(...names), anyJson, (name, value) => {
        expect(() => tsConfigParseJson({ compilerOptions: { [name]: value } })).not.toThrow()
      }),
    )
  })

  test('an option TypeScript does not know is reported by its name', () => {
    const known = new Set(compilerOptions.map((property) => property.path.slice('compilerOptions.'.length)))
    fc.assert(
      fc.property(
        fc.stringMatching(/^[a-z][a-zA-Z]{2,20}$/).filter((name) => !known.has(name)),
        (name) => {
          const { errors } = tsConfigParseJson({ compilerOptions: { [name]: true } })
          expect(errors.some((error) => error.includes(`'${name}'`))).toBe(true)
        },
      ),
    )
  })
})
