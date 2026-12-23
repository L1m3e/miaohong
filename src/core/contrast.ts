/** 把 #rrggbb 拆成三个 0 到 255 的数。 */
function parseHex(hex: string): [number, number, number] {
  const match = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex)
  if (!match) throw new Error(`不是 #rrggbb 格式的颜色：${hex}`)
  const [r, g, b] = match.slice(1).map((part) => Number.parseInt(part, 16))
  return [r!, g!, b!]
}

/** WCAG 2 的相对亮度，0 是黑，1 是白。 */
export function luminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((value) => {
    const c = value / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

/** WCAG 2 的对比度，1 到 21。正文至少要 4.5，大号文字至少要 3。 */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].toSorted((x, y) => y - x)
  return (light! + 0.05) / (dark! + 0.05)
}
