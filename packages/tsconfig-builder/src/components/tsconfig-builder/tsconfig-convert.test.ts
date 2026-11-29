import { describe, expect, test } from 'bun:test'
import { tsConfigGetAnchorId, tsConfigParseJson, tsConfigSections, tsConfigToJson } from './tsconfig-convert'

describe('tsConfigParseJson and tsConfigToJson', () => {
  test('read a tsconfig.json and write it back as written, with option values in their JSON form', () => {
    const json = { compilerOptions: { module: 'nodenext', strict: true, target: 'es2022' }, include: ['src'] }
    const { config, errors } = tsConfigParseJson(json)
    expect(errors).toEqual([])
    expect(tsConfigToJson(config)).toEqual(json)
  })

  test("report what TypeScript refuses, in TypeScript's own words", () => {
    const { errors } = tsConfigParseJson({ compilerOptions: { target: 'es1999', bogus: 1 } })
    expect(errors).toHaveLength(2)
    expect(errors[0]).toStartWith("Argument for '--target' option must be:")
    expect(errors[1]).toBe("Unknown compiler option 'bogus'.")
  })

  test('check extends and buildOptions itself, which TypeScript would read files for or ignore', () => {
    expect(tsConfigParseJson({ extends: 5, buildOptions: 'x' }).errors).toEqual([
      "Option 'extends' requires a string or an array of strings.",
      "Option 'buildOptions' requires an object.",
    ])
  })

  test('keep only the fields the input sets', () => {
    expect(tsConfigToJson(tsConfigParseJson({ compilerOptions: { strict: true } }).config)).toEqual({ compilerOptions: { strict: true } })
  })
})

describe('the builder sections', () => {
  test("follow the tsconfig schema's sections, each with an anchor of its own", () => {
    expect(tsConfigSections.length).toBeGreaterThan(0)
    const anchors = tsConfigSections.map(({ path }) => tsConfigGetAnchorId(path))
    expect(new Set(anchors).size).toBe(anchors.length)
    expect(tsConfigGetAnchorId('compilerOptions.strict')).toBe('tsconfig-compilerOptions.strict')
  })
})
