import { expect, type Page } from '@playwright/test'

export async function openPractice(page: Page, language: '中文' | '英文' = '中文') {
  await page.goto('/')
  if (language === '英文') await page.getByRole('button', { name: '英文' }).click()
  await expect(page.getByTestId('practice')).toHaveAttribute('data-ready', 'true')
  await expect(page.getByRole('textbox')).toBeFocused()
}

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
