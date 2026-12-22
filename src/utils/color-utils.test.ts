import { describe, expect, it } from 'vitest'

import { getContrastWithWhite, getReadableBackground } from './color-utils'
import { TAILWIND_PALETTE } from '../constants/tailwind-colors'

const toChannels = (hex: string) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16))

describe('getReadableBackground', () => {
  it('keeps a color that white text can already be read on', () => {
    expect(getReadableBackground('#1D4ED8')).toBe('#1D4ED8')
  })

  it.each([...TAILWIND_PALETTE.map(({ hex }) => hex), '#3b82f6', '#ffff00', '#ffffff'])(
    'gives white text at least 4.5:1 on %s',
    (hex) => {
      expect(
        getContrastWithWhite(toChannels(getReadableBackground(hex))),
      ).toBeGreaterThanOrEqual(4.5)
    },
  )

  it('darkens only as much as needed', () => {
    expect(
      getContrastWithWhite(toChannels(getReadableBackground('#3b82f6'))),
    ).toBeLessThan(5)
  })

  it('returns anything that is not a hex color as is', () => {
    expect(getReadableBackground('rgba(0,0,0,0.3)')).toBe('rgba(0,0,0,0.3)')
  })
})
