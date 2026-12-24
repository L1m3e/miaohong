import { expect, test, type Page } from '@playwright/test'
import { cells, groups, openPractice, waitUntilReady } from './helpers'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const items = (page: Page) => page.getByRole('main').getByRole('listitem')

async function addText(page: Page, content: string, title = '') {
  await page.goto('/#/texts/new')
  await page.getByLabel('标题').fill(title)
  await page.getByRole('textbox', { name: '内容' }).fill(content)
  await button(page, '保存').click()
  await expect(page.getByRole('heading', { level: 1, name: '我的文本' })).toBeVisible()
}

test('粘贴英文：整理以后拿来练，打完按回车再打一遍', async ({ page }) => {
  await addText(page, '“It’s\u00A0late,”  she said — twice.\r\n\r\n\r\n\r\nI went\nhome.', 'Late')
  await expect(items(page)).toHaveText([/Late英文 · 8 词/])
  await button(page, '练习').click()
  await waitUntilReady(page)
  await expect(page.getByLabel('选一篇文本')).toHaveText('Late')
  const sentences = await groups(page)
  expect(sentences).toEqual([`"It's late," she said - twice.`, 'I went home.'])

  for (const sentence of sentences) await page.keyboard.type(sentence)
  await expect(page.getByTestId('results')).toContainText('一次都没有打错')
  await expect(button(page, '再打一遍（Enter）')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('results')).toHaveCount(0)
  expect(await groups(page)).toEqual(sentences)
})

test('修改和删除，刷新后还在', async ({ page }) => {
  await addText(page, '第一句。第二句。')
  await expect(items(page)).toHaveText([/^第一句中文诗词 · 8 字/])
  await page.getByRole('link', { name: '修改', exact: true }).click()
  await page.getByLabel('标题').fill('改过的标题')
  await button(page, '中文文章').click()
  await button(page, '保存').click()
  await expect(items(page)).toHaveCount(1)
  await page.reload()
  await expect(items(page)).toHaveText([/^改过的标题中文文章/])

  await button(page, '删除').click()
  await button(page, '取消').click()
  await expect(items(page)).toHaveCount(1)
  await button(page, '删除').click()
  await button(page, '删除').click()
  await expect(items(page)).toHaveCount(0)
  await page.reload()
  await expect(page.getByText('把自己的作文')).toBeVisible()
})

test('导入 GBK 编码的 .txt 文件，标题用文件名', async ({ page }) => {
  await page.goto('/#/texts/new')
  await page.getByLabel('选择 .txt 文件').setInputFiles({
    name: '问候.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from([0xc4, 0xe3, 0xba, 0xc3, 0xa1, 0xa3]), // 你好。
  })
  await expect(page.getByLabel('标题')).toHaveValue('问候')
  await expect(page.getByRole('textbox', { name: '内容' })).toHaveValue('你好。')
})

test('没有内容或者太长时不能保存，说明原因', async ({ page }) => {
  await page.goto('/#/texts/new')
  await button(page, '保存').click()
  await expect(page.getByRole('alert')).toHaveText('还没有内容。')
  await page.getByRole('textbox', { name: '内容' }).fill('字'.repeat(20_001))
  await button(page, '保存').click()
  await expect(page.getByRole('alert')).toContainText('太长了')
})

test('点一个字改拼音：马上保存，练习时用改过的，改了文字也跟着走', async ({ page }) => {
  await addText(page, '朝辞白帝彩云间，千里江陵一日还。', '早发白帝城')
  await page.getByRole('link', { name: '拼音', exact: true }).click()
  await page.getByRole('button', { name: 'cháo 朝' }).click()
  await button(page, 'zhāo').click()
  await expect(page.getByRole('button', { name: 'zhāo 朝' })).toBeVisible()

  // 自己输入读音
  await page.getByRole('button', { name: 'hái 还' }).click()
  await page.getByLabel('其他读音').fill('hello')
  await button(page, '确定').click()
  await expect(page.getByRole('alert')).toHaveText('写成 zhao1 或 zhāo 这样')
  await page.getByLabel('其他读音').fill('huan2')
  await button(page, '确定').click()
  await expect(page.getByRole('button', { name: 'huán 还' })).toBeVisible()

  await page.getByRole('link', { name: '回到我的文本' }).click()
  await page.getByRole('link', { name: '修改', exact: true }).click()
  await page.getByRole('textbox', { name: '内容' }).fill('李白写道：朝辞白帝彩云间，千里江陵一日还！')
  await button(page, '保存').click()
  await button(page, '练习').click()
  await waitUntilReady(page)
  const pinyin = await page.locator('.practice-text .cell-pinyin').allTextContents()
  expect(pinyin[5]).toBe('zhāo')
  expect(pinyin.at(-2)).toBe('huán')

  // 选回自动标的读音，就不再算改过
  await page.getByRole('link', { name: '修改拼音' }).click()
  await page.getByRole('button', { name: 'zhāo 朝' }).click()
  await button(page, 'cháo').click()
  await expect(page.getByRole('button', { name: 'cháo 朝' })).not.toHaveAttribute('data-changed')
  await expect(page.getByRole('button', { name: 'huán 还' })).toHaveAttribute('data-changed')
})

test('没有文本时说明怎么添加；有几篇时可以换', async ({ page }) => {
  await openPractice(page)
  await button(page, '我的文本').click()
  await expect(page.getByText('还没有中文文本')).toBeVisible()
  await page.getByRole('link', { name: '添加一篇' }).click()
  await expect(page).toHaveURL(/#\/texts\/new$/)

  await addText(page, '第一篇的内容。', '甲')
  await addText(page, '第二篇的内容。', '乙')
  await page.goto('/#/')
  await waitUntilReady(page)
  await expect(page.locator('.practice-heading h2')).toHaveText('乙')
  await button(page, '下一篇').click()
  await expect(page.locator('.practice-heading h2')).toHaveText('甲')
  await page.getByLabel('选一篇文本').selectOption('乙')
  await expect(page.locator('.practice-heading h2')).toHaveText('乙')
})

test('文本里有打不出来的符号时不会卡住', async ({ page }) => {
  await addText(page, '★你好')
  await button(page, '练习').click()
  await waitUntilReady(page)
  await page.keyboard.insertText('星你好')
  await expect(cells(page, 'wrong')).toHaveText(['★'])
  await expect(page.getByTestId('results')).toBeVisible()
})

test('窗口很窄时，英文单词整个换行，太长的才拆开，不会撑宽页面', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await addText(page, '我们一起学 React 吧。这个词是 internationalization 。')
  await button(page, '练习').click()
  await waitUntilReady(page)
  const rowsOf = (word: string) =>
    page.locator('.practice-text .cell-unit').evaluateAll(
      (units, text) => {
        const unit = units.find((item) => [...item.querySelectorAll('.cell-char')].map(({ textContent }) => textContent).join('').startsWith(text))!
        return new Set([...unit.querySelectorAll('.cell')].map((cell) => Math.round(cell.getBoundingClientRect().top))).size
      },
      word,
    )
  expect(await rowsOf('React')).toBe(1)
  expect(await rowsOf('internationalization')).toBeGreaterThan(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})
