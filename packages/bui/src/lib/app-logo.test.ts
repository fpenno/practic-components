import { describe, expect, test } from 'bun:test'
import { appLogoBackground } from './app-logo'

describe('appLogoBackground', () => {
  test("is the light logo's circle colour, so a redrawn logo cannot leave its icons on another colour", async () => {
    const svg = await Bun.file(new URL('../assets/practic-logo-light.svg', import.meta.url)).text()
    expect(svg).toContain(`<circle cx="46" cy="50" r="36" fill="${appLogoBackground}"/>`)
  })
})
