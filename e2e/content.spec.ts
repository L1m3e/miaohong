import { expect, test, type Page } from '@playwright/test'
import { cells, createIme, groups, openPractice, status, waitUntilReady } from './helpers'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const heading = (page: Page) => page.locator('.practice-heading')
const results = (page: Page) => page.getByTestId('results')
const typeAll = async (page: Page) => {
  for (const group of await groups(page)) await page.keyboard.insertText(group)
}

test('选一首诗词，显示标题和作者，刷新后还是这一首', async ({ page }) => {
  await openPractice(page)
  await expect(heading(page)).toHaveText('静夜思唐 · 李白')
  await page.getByLabel('选一首诗词').selectOption('定风波')
  await waitUntilReady(page)
  await expect(heading(page)).toHaveText('定风波宋 · 苏轼')
  expect(await groups(page)).toEqual([
    '莫听穿林打叶声，',
    '何妨吟啸且徐行。',
    '竹杖芒鞋轻胜马，',
    '谁怕？一蓑烟雨任平生。',
    '料峭春风吹酒醒，',
    '微冷，山头斜照却相迎。',
    '回首向来萧瑟处，',
    '归去，也无风雨也无晴。',
  ])
  await page.reload()
  await waitUntilReady(page)
  await expect(heading(page)).toHaveText('定风波宋 · 苏轼')
  await expect(page.getByLabel('选一首诗词').locator('option')).toHaveCount(30)
})

test('选中文的句子、词汇和难度，刷新后还在', async ({ page }) => {
  await openPractice(page)
  await button(page, '句子').click()
  await waitUntilReady(page)
  expect(await groups(page)).toHaveLength(5)

  await button(page, '词汇').click()
  await button(page, '困难').click()
  await waitUntilReady(page)
  expect(await groups(page)).toHaveLength(3)
  await expect(page.locator('.practice-text .cell-unit')).toHaveCount(30)

  await page.reload()
  await waitUntilReady(page)
  await expect(button(page, '词汇')).toHaveAttribute('aria-pressed', 'true')
  await expect(button(page, '困难')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.practice-text .cell-unit')).toHaveCount(30)
})

test('窗口很窄时，四字词也不会被拆到两行', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await openPractice(page, { zhKind: 'words', level: 'hard' })
  const rows = await page.locator('.practice-text .cell-unit').evaluateAll((words) =>
    words.map((word) => new Set([...word.querySelectorAll('.cell')].map((cell) => Math.round(cell.getBoundingClientRect().top))).size),
  )
  expect(rows).toHaveLength(30)
  expect(new Set(rows)).toEqual(new Set([1]))
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('词汇：词和词之间不用打空格，换一组以后没有重复的词', async ({ page }) => {
  await openPractice(page, { zhKind: 'words' })
  const words = () => page.locator('.practice-text .cell-unit').evaluateAll((items) =>
    items.map((item) => [...item.querySelectorAll('.cell-char')].map(({ textContent }) => textContent).join('')),
  )
  const first = await words()
  await page.keyboard.insertText(first.slice(0, 3).join(''))
  await expect(cells(page, 'wrong')).toHaveCount(0)
  await expect(cells(page, 'ok')).toHaveCount(first.slice(0, 3).join('').length)

  await button(page, '换一组词').click()
  await waitUntilReady(page)
  const second = await words()
  expect(new Set([...first, ...second]).size).toBe(60)
})

test('换一轮时，等这一轮的字体加载好才显示', async ({ page }) => {
  await openPractice(page)
  await button(page, '换一首').click()
  await expect(heading(page)).not.toContainText('静夜思')
  await waitUntilReady(page)
  const text = (await groups(page)).join('')
  expect(await page.evaluate((chars) => document.fonts.check("40px 'Noto Serif SC Variable'", chars), text)).toBe(true)
})

test('打完一首诗，显示总成绩，按回车换一首', async ({ page }) => {
  await openPractice(page)
  await page.keyboard.insertText('床钱明月光，')
  await expect(results(page)).toHaveCount(0)
  await page.waitForTimeout(100)
  await page.keyboard.insertText('疑是地上霜。举头望明月，')
  await page.waitForTimeout(100)
  await page.keyboard.insertText('低头思故乡。')

  await expect(results(page)).toBeInViewport()
  await expect(results(page).locator('.results-total')).toContainText(/速度\d+ 字\/分正确率95%用时0:0\d/)
  await expect(page.getByTestId('common-mistakes').locator('li')).toHaveText(['前 1 次，打成 钱'])
  await expect(page.getByTestId('group-scores').locator('li')).toHaveCount(4)
  await expect(page.getByTestId('group-scores').locator('li').first()).toContainText('床前明月光，')
  await expect(page.getByTestId('group-scores').locator('li').first()).toContainText('83%')

  await page.keyboard.press('Enter')
  await expect(heading(page)).not.toContainText('静夜思')
  await waitUntilReady(page)
  await expect(results(page)).toHaveCount(0)
  await expect(cells(page, 'current')).toHaveCount(1)
  await expect(page.getByLabel('选一首诗词')).not.toHaveValue('静夜思')
})

test('再打一遍：还是同一首，从头开始', async ({ page }) => {
  await openPractice(page, { poem: '登鹳雀楼' })
  await typeAll(page)
  await expect(results(page)).toContainText('一次都没有打错')
  await button(page, '再打一遍').click()
  await expect(results(page)).toHaveCount(0)
  await expect(heading(page)).toContainText('登鹳雀楼')
  await expect(cells(page, 'current')).toHaveText('白')
  await expect(page.getByRole('textbox')).toBeFocused()
})

test('打完就结束，之后多打的字和退格不改变总成绩', async ({ page }) => {
  await openPractice(page)
  await page.keyboard.insertText('床前明月光，疑是地上霜。举头望明月，低头思故乡，')
  const total = await results(page).textContent()
  await page.keyboard.insertText('我')
  await page.keyboard.press('Backspace')
  await page.keyboard.press('Backspace')
  await expect(cells(page, 'wrong')).toHaveText(['。'])
  await expect(results(page)).toHaveText(total!)
  await expect(results(page)).toBeInViewport()
})

test('英文单词：词之间打空格，总成绩有 WPM 和字符/分', async ({ page }) => {
  await openPractice(page, { language: 'en', enKind: 'words' })
  const [first, ...rest] = await groups(page)
  expect(rest).toHaveLength(2)
  expect(first!.split(' ')).toHaveLength(10)
  await page.keyboard.type(first!)
  await expect(status(page, '上一组')).toContainText('WPM')
  for (const group of rest) await page.keyboard.type(` ${group}`)
  await expect(results(page).locator('.results-total')).toContainText(/\d+ WPM\d+ 字符\/分正确率100%/)
  await page.keyboard.press('Enter')
  await expect(results(page)).toHaveCount(0)
  expect(await groups(page)).not.toContain(first)
})

test('换一轮之后，不用重新确认是不是在用全拼', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', '只有 Chromium 能模拟输入法')
  await openPractice(page)
  const ime = await createIme(page)
  for (const [letters, text] of [['chuang', '床'], ['qian ming', '前明'], ['yue guang', '月光']] as const) {
    await ime.compose(letters)
    await ime.commit(text)
  }
  await page.keyboard.insertText('，疑是地上霜。举头望明月，低头思故乡。')
  await page.keyboard.press('Enter')
  await expect(heading(page)).not.toContainText('静夜思')
  await waitUntilReady(page)
  await ime.compose('zzz')
  await expect(page.locator('.input-mismatch')).toHaveText('zzz')
})

test('内容下载失败时，说明怎么办', async ({ page }) => {
  await page.route(/\/zh-.*\.js/, (route) => route.abort())
  await page.goto('/')
  await expect(page.getByText('内容没有加载成功')).toBeVisible()
})
