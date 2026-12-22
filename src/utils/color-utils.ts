const WHITE_TEXT_MIN_CONTRAST = 4.5
const DARKEN_STEP = 0.96
const HEX_COLOR = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i

function getLuminance(channels: number[]): number {
  const [red = 0, green = 0, blue = 0] = channels.map((channel) => {
    const ratio = channel / 255
    return ratio <= 0.04045 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

/** WCAG contrast ratio between white and an `[r, g, b]` color */
export function getContrastWithWhite(channels: number[]): number {
  return 1.05 / (getLuminance(channels) + 0.05)
}

/**
 * Background for white text on a color picked by the user: the same color, darkened only as much as
 * the text needs to be readable (4.5:1). Swatches with no text keep the original color. Anything
 * that isn't a `#rrggbb` color is returned as is.
 */
export function getReadableBackground(color: string): string {
  const match = HEX_COLOR.exec(color)
  if (!match) return color

  let channels = match.slice(1).map((channel) => parseInt(channel, 16))
  if (getContrastWithWhite(channels) >= WHITE_TEXT_MIN_CONTRAST) return color

  while (getContrastWithWhite(channels) < WHITE_TEXT_MIN_CONTRAST) {
    channels = channels.map((channel) => Math.floor(channel * DARKEN_STEP))
  }
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}
