import { expect, test, type Page } from '@playwright/test'

async function open(page: Page, language: '中文' | '英文' = '中文') {
  await page.goto('/')
  if (language === '英文') await page.getByRole('button', { name: '英文' }).click()
  await expect(page.getByTestId('practice')).toHaveAttribute('data-ready', 'true')
  await expect(page.getByRole('textbox')).toBeFocused()
}

/** 用 Chromium 的调试接口模拟输入法。它会触发真正的 composition 事件，但没有候选框。 */
async function createIme(page: Page) {
  const client = await page.context().newCDPSession(page)
  return {
    compose: (letters: string) =>
      client.send('Input.imeSetComposition', { text: letters, selectionStart: letters.length, selectionEnd: letters.length }),
    commit: (text: string) => client.send('Input.insertText', { text }),
  }
}

const cells = (page: Page, state: string) => page.locator(`.practice-text .cell[data-state="${state}"] .cell-char`)
const letters = (page: Page, state: string) => page.locator(`.latin-line [data-state="${state}"]`)
const status = (page: Page, label: string) => page.locator('.status-bar p').filter({ hasText: label })

test.describe('中文，用模拟的输入法', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', '只有 Chromium 能模拟输入法')

  test('选字之前只显示字母，选字之后逐字判断', async ({ page }) => {
    await open(page)
    const ime = await createIme(page)
    await ime.compose('chuang qian')
    await expect(page.locator('.input-letters')).toHaveText('chuang qian')
    await expect(cells(page, 'current')).toHaveText('床')
    await expect(cells(page, 'wrong')).toHaveCount(0)

    await ime.commit('床钱明')
    await expect(page.locator('.input-letters')).toHaveCount(0)
    await expect(cells(page, 'ok')).toHaveText(['床', '明'])
    await expect(cells(page, 'wrong')).toHaveText(['前'])
    await expect(page.locator('.cell[data-state="wrong"] .cell-below')).toHaveText('钱')
    await expect(cells(page, 'current')).toHaveText('月')
  })

  test('多出来的字算进下一组，并显示上一组的成绩', async ({ page }) => {
    await open(page)
    const ime = await createIme(page)
    await expect(status(page, '上一组')).toContainText('—')
    await ime.compose('c')
    await page.waitForTimeout(50)
    await ime.commit('床前明月光，疑是')
    await expect(cells(page, 'ok')).toHaveCount(8)
    await expect(cells(page, 'current')).toHaveText('地')
    await expect(status(page, '上一组')).toContainText('字/分')
    await expect(status(page, '正确率')).toContainText('100%')
  })

  test('textarea 在当前字的正下方，跟着位置移动，换行后也对', async ({ page }) => {
    await open(page)
    const ime = await createIme(page)
    const offset = async () => {
      const current = (await page.locator('.cell[data-state="current"] .cell-char').boundingBox())!
      const textarea = (await page.getByRole('textbox').boundingBox())!
      return { left: textarea.x - current.x, top: textarea.y - (current.y + current.height) }
    }
    for (const text of ['床', '前明月光，', '疑是地上霜。举头望明月，低头思故乡。清晨的风很轻，山上的树林']) {
      const { left, top } = await offset()
      expect(Math.abs(left)).toBeLessThan(1)
      expect(Math.abs(top)).toBeLessThan(1)
      await ime.compose('a')
      await ime.commit(text)
    }
    const { left, top } = await offset()
    expect(Math.abs(left)).toBeLessThan(1)
    expect(Math.abs(top)).toBeLessThan(1)
  })

  test('字母很长时不会超出文字区，也不会撑出横向滚动条', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await open(page)
    const ime = await createIme(page)
    await ime.compose('a')
    await ime.commit('床前明月光')
    await ime.compose('yi shi di shang shuang ju tou wang ming yue')
    const container = (await page.getByTestId('practice-text').boundingBox())!
    const label = (await page.locator('.input-letters').boundingBox())!
    expect(label.x + label.width).toBeLessThanOrEqual(container.x + container.width + 1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  })

  test('打到后面时，当前行保持在窗口的上半部分', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 })
    await open(page)
    const ime = await createIme(page)
    for (const text of ['床前明月光，疑是地上霜。', '举头望明月，低头思故乡。', '清晨的风很轻，山上的树林安静极了。', '他问：“你听见钟声了吗？”我点点头，']) {
      await ime.compose('a')
      await ime.commit(text)
      const { y } = (await cells(page, 'current').boundingBox())!
      expect(y).toBeGreaterThan(0)
      expect(y).toBeLessThan(350)
    }
  })

  test('打英文时开着中文输入法，会提示切换', async ({ page }) => {
    await open(page, '英文')
    const ime = await createIme(page)
    await ime.compose('t')
    await ime.commit('他')
    await expect(page.locator('.input-hint')).toHaveText('请切换到英文输入')
    await expect(letters(page, 'current')).toHaveText('T')
    await expect(letters(page, 'wrong')).toHaveCount(0)
  })
})

for (const { language, item, wrong } of [
  { language: '中文', item: '.practice-text .cell', wrong: '床钱' },
  { language: '英文', item: '.latin-line span', wrong: 'The morning trxin was lat' },
] as const) {
  test(`${language}：打字、打错、退格时，每个字的位置都不动`, async ({ page }) => {
    await open(page, language)
    const positions = () =>
      page.locator(item).evaluateAll((items) =>
        items.map((element) => {
          const { x, y, width } = element.getBoundingClientRect()
          return [x, y, width].map((value) => value.toFixed(1)).join()
        }),
      )
    const before = await positions()
    await page.keyboard.insertText(wrong)
    await expect(page.locator('.practice-text [data-state="wrong"]')).toHaveCount(1)
    expect(await positions()).toEqual(before)
    await page.keyboard.press('Backspace')
    expect(await positions()).toEqual(before)
  })
}

test('连续退格，可以退回上一组，改对后仍然算错过一次', async ({ page }) => {
  await open(page)
  await page.keyboard.insertText('床前明月光。')
  await page.keyboard.insertText('疑')
  await expect(cells(page, 'current')).toHaveText('是')
  await page.keyboard.press('Backspace')
  await page.keyboard.press('Backspace')
  await expect(cells(page, 'current')).toHaveText('，')
  await page.keyboard.insertText('，')
  await expect(cells(page, 'ok')).toHaveCount(6)
  await expect(status(page, '正确率')).toContainText('85%')
})

test('打中文时忘了切换输入法：提示切换，不算错', async ({ page }) => {
  await open(page)
  await page.keyboard.type('chuang ')
  await expect(page.locator('.input-hint')).toHaveText('请切换到中文输入法')
  await expect(cells(page, 'current')).toHaveText('床')
  await expect(cells(page, 'wrong')).toHaveCount(0)
  await expect(status(page, '用时')).toContainText('0:00')
})

test('英文：打错、退格、打完一整轮，再按回车重来', async ({ page }) => {
  await open(page, '英文')
  await page.keyboard.type('The mornimg')
  await expect(letters(page, 'wrong')).toHaveText(['n'])
  await page.keyboard.press('Backspace')
  await page.keyboard.press('Backspace')
  await page.keyboard.type('ng train was late, so we walked along the river instead.')
  await expect(status(page, '上一组')).toContainText('WPM')
  await expect(status(page, '平均')).toContainText('字符/分')

  // 句子之间习惯性打一个空格，不算错
  await page.keyboard.type(' Nobody minded: the water was calm, and the light was soft.')
  await page.keyboard.type(`"Let's do this again," she said, and we all agreed.`)
  await expect(letters(page, 'wrong')).toHaveCount(0)
  await expect(letters(page, 'todo')).toHaveCount(0)
  await expect(page.getByRole('button', { name: '再来一遍' })).toBeVisible()

  await page.keyboard.press('Enter')
  await expect(letters(page, 'current')).toHaveText('T')
  await expect(letters(page, 'ok')).toHaveCount(0)
  await page.keyboard.type('The')
  await expect(letters(page, 'ok')).toHaveCount(3)
})

// 删一个词的快捷键：Mac 是 Option + 退格，Windows 和 Linux（GitHub CI）是 Ctrl + 退格
const deleteWordKey = process.platform === 'darwin' ? 'Alt+Backspace' : 'Control+Backspace'

test('用快捷键删一个词', async ({ page }) => {
  await open(page, '英文')
  await page.keyboard.type('The morn')
  await page.keyboard.press(deleteWordKey)
  await expect(letters(page, 'ok')).toHaveCount(4)
})

test('方向键不会让退格失效，粘贴不算打字', async ({ page }) => {
  await open(page, '英文')
  await page.keyboard.type('The')
  for (const key of ['ArrowLeft', 'ArrowUp', 'Home']) await page.keyboard.press(key)
  await page.keyboard.press('Backspace')
  await expect(letters(page, 'ok')).toHaveCount(2)

  await page.evaluate(() => {
    const data = new DataTransfer()
    data.setData('text/plain', 'e morning')
    document.activeElement!.dispatchEvent(
      new InputEvent('beforeinput', { inputType: 'insertFromPaste', dataTransfer: data, cancelable: true, bubbles: true }),
    )
  })
  await expect(letters(page, 'ok')).toHaveCount(2)
})

test('离开输入框就暂停，点文字区继续', async ({ page }) => {
  await open(page, '英文')
  await page.keyboard.type('The')
  await page.getByRole('textbox').blur()
  await expect(page.getByText('已暂停，点一下这里继续')).toBeVisible()
  await page.locator('.latin-line').first().click()
  await expect(page.getByText('已暂停，点一下这里继续')).toHaveCount(0)
  await page.keyboard.type(' m')
  await expect(letters(page, 'ok')).toHaveCount(5)
})

test('打字时其他东西淡下去，动一下鼠标就恢复', async ({ page }) => {
  await open(page, '英文')
  const root = page.locator('html')
  await page.keyboard.type('The')
  await expect(root).toHaveAttribute('data-typing', '')
  await page.mouse.move(200, 200)
  await page.mouse.move(210, 210)
  await expect(root).not.toHaveAttribute('data-typing', '')
})
