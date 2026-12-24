import { expect, test, type Page } from '@playwright/test'

async function openPractice(page: Page) {
  await page.goto('/')
  await expect(page.getByTestId('practice')).toHaveAttribute('data-ready', 'true')
  return page.locator('.practice-text .cells').first()
}

test('显示之前，这一行要用的字体已经加载好', async ({ page }) => {
  await openPractice(page)
  const loaded = await page.evaluate(() => ({
    hanzi: document.fonts.check("40px 'Noto Serif SC Variable'", '床前明月光，'),
    letters: document.fonts.check("16px 'Source Serif 4 Variable'", 'chuang qian ming yue guang'),
  }))
  expect(loaded).toEqual({ hanzi: true, letters: true })
})

for (const width of [1280, 360]) {
  test(`最宽的拼音连在一起也不重叠，窗口宽 ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    const line = await openPractice(page)

    // 把前四个字换成最宽的拼音，量每个拼音实际占的位置
    const result = await line.evaluate(async (element) => {
      const words = [
        ['床', 'chuáng'],
        ['装', 'zhuāng'],
        ['双', 'shuāng'],
        ['窗', 'chuāng'],
      ]
      const cells = [...element.querySelectorAll('.cell')]
      const before = cells.map((cell) => cell.getBoundingClientRect().width)
      words.forEach(([char, pinyin], index) => {
        cells[index]!.querySelector('.cell-char')!.textContent = char!
        cells[index]!.querySelector('.cell-pinyin')!.textContent = pinyin!
      })
      await document.fonts.load("16px 'Source Serif 4 Variable'", 'chuángzhuāngshuāng')
      await document.fonts.ready

      const range = document.createRange()
      const boxes = words.map((_, index) => {
        range.selectNodeContents(cells[index]!.querySelector('.cell-pinyin')!)
        const { left, right } = range.getBoundingClientRect()
        return { left, right }
      })
      return {
        before,
        after: cells.map((cell) => cell.getBoundingClientRect().width),
        fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
        gaps: boxes.slice(1).map((box, index) => box.left - boxes[index]!.right),
      }
    })

    // 相邻拼音之间至少留半个拼音字母的空，约 0.15 倍汉字字号
    for (const gap of result.gaps) expect(gap).toBeGreaterThan(result.fontSize * 0.15)
    // 换了内容，格子宽度不变，都是 1.5 倍字号，标点也一样
    expect(result.after).toEqual(result.before)
    for (const cell of result.after) expect(cell).toBeCloseTo(result.fontSize * 1.5, 1)
  })
}
