export interface FontRequest {
  /** CSS font 简写，例如 "500 40px 'Noto Serif SC Variable'" */
  font: string
  /** 要用到的字。浏览器只下载包含这些字的文件。 */
  text: string
}

/**
 * 提前加载好要用的字，避免打字过程中字体突然变样。
 * 网络太慢时不会一直等：超时返回 false，先用系统字体。
 */
export function loadFonts(requests: FontRequest[], timeoutMs = 3000): Promise<boolean> {
  const loaded = Promise.all(requests.map(({ font, text }) => document.fonts.load(font, text))).then(
    () => true,
    () => false,
  )
  const timeout = new Promise<boolean>((resolve) => {
    setTimeout(() => resolve(false), timeoutMs)
  })
  return Promise.race([loaded, timeout])
}
