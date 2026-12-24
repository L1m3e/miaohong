import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { groups, openPractice, waitUntilReady } from './helpers'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const rows = (page: Page) => page.locator('.history-table tbody tr')
const openHistory = (page: Page) => page.getByRole('navigation').getByRole('link', { name: '成绩' }).click()

async function finishRound(page: Page) {
  const [first, ...rest] = await groups(page)
  await page.keyboard.insertText(first!)
  await page.waitForTimeout(60)
  for (const group of rest) await page.keyboard.insertText(group)
  await expect(page.getByTestId('results')).toBeVisible()
}

test('打完一轮就记下来，中文和英文分开看', async ({ page }) => {
  await openPractice(page)
  await openHistory(page)
  await expect(page.getByText('还没有成绩')).toBeVisible()

  await page.getByRole('link', { name: '练习', exact: true }).click()
  await waitUntilReady(page)
  await finishRound(page)
  await openHistory(page)
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page)).toContainText(/静夜思\d+ 字\/分100%0:00/)
  await expect(page.getByText('再打一轮，这里会画出速度的变化')).toBeVisible()

  await button(page, '英文').click()
  await expect(rows(page)).toHaveCount(0)
})

test('两轮以后画出曲线，可以按内容筛选，用键盘也能看每一轮', async ({ page }) => {
  await openPractice(page)
  await finishRound(page)
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('results')).toHaveCount(0)
  await waitUntilReady(page)
  await finishRound(page)
  await button(page, '词汇').click()
  await waitUntilReady(page)
  await finishRound(page)

  await openHistory(page)
  await expect(rows(page)).toHaveCount(3)
  await expect(rows(page).first()).toContainText('词汇（简单）')
  await expect(page.locator('.chart-dot')).toHaveCount(3)

  const slider = page.getByLabel('一轮一轮地看速度')
  await slider.focus()
  await expect(page.locator('.chart-tooltip')).toContainText('词汇（简单）')
  await page.keyboard.press('Home')
  await expect(page.locator('.chart-tooltip')).toContainText('静夜思')
  await slider.blur()
  await expect(page.locator('.chart-tooltip')).toHaveCount(0)
  await page.locator('.speed-chart').hover()
  await expect(page.locator('.chart-tooltip')).toContainText('正确率')

  await button(page, '诗词').click()
  await expect(rows(page)).toHaveCount(2)
  await button(page, '词汇').click()
  await expect(rows(page)).toHaveCount(1)
})

test('导出，再导入到另一个浏览器；重复导入不会多出来，也不覆盖', async ({ page, browser }) => {
  await openPractice(page, { pinyin: 'never' })
  await finishRound(page)
  await page.goto('/#/texts/new')
  await page.getByRole('textbox', { name: '内容' }).fill('你好。')
  await button(page, '保存').click()
  await expect(page.getByTestId('backup-reminder')).toContainText('有 1 篇文本和 1 轮成绩还没有备份')
  await page.getByRole('link', { name: '去备份' }).click()
  await expect(button(page, '导出备份')).toBeInViewport()

  const downloading = page.waitForEvent('download')
  await button(page, '导出备份').click()
  const download = await downloading
  expect(download.suggestedFilename()).toMatch(/^miaohong-\d{4}-\d\d-\d\d\.json$/)
  await expect(page.getByTestId('backup-status')).toContainText('之后没有新的内容')
  const buffer = await readFile(await download.path())

  const other = await browser.newPage()
  await other.goto('/#/history')
  const choose = () => other.getByLabel('选择备份文件').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer })
  await choose()
  await expect(other.locator('output')).toHaveText('导入了 1 篇文本和 1 轮成绩。')
  await expect(rows(other)).toHaveCount(1)
  await expect(other.getByTestId('backup-status')).toContainText('之后没有新的内容')
  await other.goto('/#/')
  await expect(button(other, '不显示')).toHaveAttribute('aria-pressed', 'true')

  // 改了文本以后再导入旧的备份，保留改过的
  await other.goto('/#/texts')
  await other.getByRole('link', { name: '修改', exact: true }).click()
  await other.getByLabel('标题').fill('新的标题')
  await button(other, '保存').click()
  await expect(other.getByText('新的标题')).toBeVisible()
  await other.goto('/#/history')
  await choose()
  await expect(other.locator('output')).toHaveText('导入了 0 篇文本和 0 轮成绩。2 条这里已经有了，保持原样。')
  await other.goto('/#/texts')
  await expect(other.getByText('新的标题')).toBeVisible()
  await other.close()
})

test('选错文件时说清楚', async ({ page }) => {
  await page.goto('/#/history')
  await page.getByLabel('选择备份文件').setInputFiles({ name: 'a.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(page.locator('output')).toHaveText('这不是描红导出的文件，什么都没有导入。')
})

test('浏览器不允许保存数据时，照样可以练习', async ({ page }) => {
  await page.addInitScript(() => {
    // Safari 还有一个旧的名字
    for (const name of ['indexedDB', 'webkitIndexedDB']) Object.defineProperty(window, name, { value: undefined })
  })
  await openPractice(page)
  await finishRound(page)
  await expect(page.getByTestId('results')).toContainText('这次的成绩没有存下来')
  await openHistory(page)
  await expect(page.getByText('读不到成绩')).toBeVisible()
})
