import { expect, type Page } from '@playwright/test'

export async function waitUntilReady(page: Page) {
  await expect(page.getByTestId('practice')).toHaveAttribute('data-ready', 'true')
  await expect(page.getByRole('textbox')).toBeFocused()
}

/**
 * 打开练习页。没有写的设置用默认值，也就是中文诗词《静夜思》。
 * 随机数固定是 0，每次抽到的内容一样，英文短文是第一篇。
 */
export async function openPractice(page: Page, settings: Record<string, string> = {}) {
  await page.addInitScript((stored) => {
    Math.random = () => 0
    if (localStorage.getItem('miaohong:settings') === null) localStorage.setItem('miaohong:settings', stored)
  }, JSON.stringify(settings))
  await page.goto('/')
  await waitUntilReady(page)
}

/** 这一轮每一组的文字 */
export const groups = async (page: Page) => (await page.locator('#practice-text').textContent())!.split('\n')

/** 用 Chromium 的调试接口模拟输入法。它会触发真正的 composition 事件，但没有候选框。 */
export async function createIme(page: Page) {
  const client = await page.context().newCDPSession(page)
  return {
    compose: (letters: string) =>
      client.send('Input.imeSetComposition', { text: letters, selectionStart: letters.length, selectionEnd: letters.length }),
    commit: (text: string) => client.send('Input.insertText', { text }),
  }
}

/** 某种状态的汉字 */
export const cells = (page: Page, state: string) =>
  page.locator(`.practice-text .cell[data-state="${state}"] .cell-char`)

export const status = (page: Page, label: string) => page.locator('.status-bar p').filter({ hasText: label })
