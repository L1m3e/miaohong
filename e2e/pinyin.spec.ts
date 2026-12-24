import { expect, test, type Page } from '@playwright/test'
import { cells, createIme, openPractice, status } from './helpers'

const pinyin = (page: Page) => page.locator('.practice-text .cells').first().locator('.cell-pinyin')
const below = (page: Page) => page.locator('.practice-text .cell[data-state="wrong"] .cell-below')
/** 打成的拼音。多出或打错的字母放在 <> 里，漏掉的放在 [] 里。 */
const typedPinyin = (page: Page) =>
  page.locator('.typed-pinyin').evaluateAll((items) =>
    items.map((item) =>
      [...item.querySelectorAll('span')]
        .map(({ dataset, textContent }) => ({ same: textContent, wrong: `<${textContent}>`, missing: `[${textContent}]` })[dataset.kind!])
        .join(''),
    ),
  )

test('每个字上方有拼音，标点上方留空', async ({ page }) => {
  await openPractice(page)
  await expect(pinyin(page)).toHaveText(['chuáng', 'qián', 'míng', 'yuè', 'guāng', ''])
})

test('打错的字下方：读音相同标同音字，读音不同标出不一样的字母，标点显示打成了什么', async ({ page }) => {
  await openPractice(page)
  await page.keyboard.insertText('窗强民月关。')
  await expect(below(page)).toHaveText(['窗同音字', 'qiang', 'ming', 'guang', '。'])
  expect(await typedPinyin(page)).toEqual(['qian<g>', 'min[g]', 'guan[g]'])
})

test('三种显示方式：字的位置不动，刷新后还在，点完可以接着打', async ({ page }) => {
  await openPractice(page)
  const positions = () =>
    page.locator('.practice-text .cell-char').evaluateAll((items) =>
      items.map((item) => {
        const { x, y } = item.getBoundingClientRect()
        return `${Math.round(x)},${Math.round(y)}`
      }),
    )
  const before = await positions()
  await page.keyboard.insertText('床强')

  await page.getByRole('button', { name: '打错才显示' }).click()
  await expect(pinyin(page)).toHaveText(['', 'qián', '', '', '', ''])
  expect(await positions()).toEqual(before)

  await page.getByRole('button', { name: '不显示', exact: true }).click()
  await expect(pinyin(page)).toHaveText(['', '', '', '', '', ''])
  expect(await typedPinyin(page)).toEqual(['qian<g>'])
  expect(await positions()).toEqual(before)

  await expect(page.getByRole('textbox')).toBeFocused()
  await page.keyboard.insertText('明')
  await expect(cells(page, 'ok')).toHaveText(['床', '明'])

  await page.reload()
  await expect(page.getByTestId('practice')).toHaveAttribute('data-ready', 'true')
  await expect(page.getByRole('button', { name: '不显示', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(pinyin(page)).toHaveText(['', '', '', '', '', ''])
})

for (const width of [1280, 360]) {
  test(`下方的说明不会超出格子，窗口宽 ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await openPractice(page)
    // 第一个字是"床"。这些是最宽的几种情况：漏字母、全错、同音字。
    for (const char of ['穿', '窜', '装', '双', '想', '窗']) {
      await page.keyboard.insertText(char)
      const { content, cell } = await below(page).evaluate((element) => {
        const range = document.createRange()
        range.selectNodeContents(element)
        return { content: range.getBoundingClientRect().width, cell: element.getBoundingClientRect().width }
      })
      expect(content, char).toBeGreaterThan(0)
      expect(content, char).toBeLessThanOrEqual(cell)
      await page.keyboard.press('Backspace')
      await expect(below(page)).toHaveCount(0)
    }
  })
}

test('打完一轮，显示每一类错误有几次', async ({ page }) => {
  await openPractice(page)
  await page.keyboard.insertText('窗强')
  await page.keyboard.press('Backspace')
  await page.keyboard.insertText('前明月光，')
  await expect(page.getByTestId('mistake-types')).toHaveCount(0)
  await page.keyboard.insertText('疑是地桑霜。举头望明月，低头思故乡！')
  await expect(page.getByTestId('mistake-types').locator('li')).toHaveText(['前后鼻音 1', '平翘舌 1', '同音字选错 1', '其他 1'])
})

test('拼音字典下载失败时，照样显示拼音，只是不比较读音', async ({ page }) => {
  await page.route(/dictionary-.*\.js/, (route) => route.abort())
  await openPractice(page)
  await page.keyboard.insertText('床强')
  await expect(below(page)).toHaveText('强')
  await expect(pinyin(page)).toHaveText(['chuáng', 'qián', 'míng', 'yuè', 'guāng', ''])
  await page.keyboard.insertText('明月光，疑是地上霜。举头望明月，低头思故乡。')
  await expect(page.getByTestId('common-mistakes')).toContainText('前 1 次，打成 强')
  await expect(page.getByTestId('mistake-types')).toHaveCount(0)
})

test('多音字按实际打的读音判断', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', '只有 Chromium 能模拟输入法')
  await openPractice(page, { poem: '清明' })
  const ime = await createIme(page)
  await expect(cells(page, 'current')).toHaveText('清')

  await ime.compose('qin')
  await ime.commit('亲')
  await expect(below(page)).toHaveText('qing')
  expect(await typedPinyin(page)).toEqual(['qin[g]'])

  await page.keyboard.press('Backspace')
  await ime.compose('qing')
  await ime.commit('亲')
  await expect(below(page)).toHaveText('亲同音字')
})

test.describe('选字之前的提醒', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', '只有 Chromium 能模拟输入法')

  test('确认在用全拼以后才提醒，重来以后不用重新确认', async ({ page }) => {
    await openPractice(page)
    const ime = await createIme(page)
    const mismatch = page.locator('.input-mismatch')
    const type = async (letters: string, text: string) => {
      await ime.compose(letters)
      await ime.commit(text)
    }

    await ime.compose('cuang')
    await expect(page.locator('.input-letters')).toHaveText('cuang')
    await expect(mismatch).toHaveCount(0)

    await type('chuang', '床')
    await type('qian ming', '前明')
    await type('yue guang', '月光')
    await type('', '，')
    await ime.compose('yi sh')
    await expect(page.locator('.input-letters')).toHaveText('yi sh')
    await expect(mismatch).toHaveCount(0)
    await ime.compose('yi si di')
    await expect(mismatch).toHaveText('i di')
    // 只是提醒，不算打错
    await expect(cells(page, 'wrong')).toHaveCount(0)
    await expect(status(page, '正确率')).toContainText('100%')

    await type('yi si', '疑似')
    await page.getByRole('button', { name: '重来' }).click()
    await expect(cells(page, 'current')).toHaveText('床')
    await ime.compose('cuang')
    await expect(mismatch).toHaveText('uang')
  })

  test('用简拼时不提醒', async ({ page }) => {
    await openPractice(page)
    const ime = await createIme(page)
    for (const [letters, text] of [['cqmyg', '床前明月光'], ['', '，'], ['ysds', '疑是地上'], ['s', '霜'], ['', '。']] as const) {
      await ime.compose(letters)
      await ime.commit(text)
    }
    await ime.compose('zzz')
    await expect(page.locator('.input-letters')).toHaveText('zzz')
    await expect(page.locator('.input-mismatch')).toHaveCount(0)
  })
})
