import { expect, test } from '@playwright/test'

const pages = [
  { label: '练习', hash: '#/', title: '描红' },
  { label: '我的文本', hash: '#/texts', title: '我的文本 · 描红' },
  { label: '成绩', hash: '#/history', title: '成绩 · 描红' },
  { label: '外观', hash: '#/appearance', title: '外观 · 描红' },
]

test('四个页面可以切换，刷新后停在原来的页面', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: '主导航' })

  for (const { label, hash, title } of [...pages.slice(1), pages[0]!]) {
    await nav.getByRole('link', { name: label }).click()
    await expect(page).toHaveURL(`/${hash}`)
    await expect(page).toHaveTitle(title)
    await expect(page.getByRole('heading', { level: 1, name: label })).toBeAttached()
    await expect(nav.locator('[aria-current="page"]')).toHaveText(label)

    await page.reload()
    await expect(page).toHaveTitle(title)
  }
})

test('不认识的地址回到练习页', async ({ page }) => {
  await page.goto('/#/nowhere')
  await expect(page).toHaveURL('/#/')
})

test('事件录制页不在正式版本里', async ({ page }) => {
  await page.goto('/#/dev/recorder')
  await expect(page).toHaveURL('/#/')
})

test('网站标题上方有拼音', async ({ page }) => {
  await page.goto('/')
  const title = page.getByRole('link', { name: '描红，回到练习页' })
  await expect(title.locator('.cell-pinyin')).toHaveText(['miáo', 'hóng'])
  await expect(title.locator('.cell-char')).toHaveText(['描', '红'])
})

test('不向别的网站发请求，默认不下载文楷', async ({ page, baseURL }) => {
  const urls: string[] = []
  page.on('request', (request) => urls.push(request.url()))
  for (const { hash } of pages) {
    await page.goto(`/${hash}`)
    await page.waitForLoadState('networkidle')
  }
  expect(urls.filter((url) => !url.startsWith(baseURL!) && !url.startsWith('data:'))).toEqual([])
  expect(urls.filter((url) => /wenkai/i.test(url))).toEqual([])
})

test('手机宽度下不会左右滚动', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  for (const { hash } of pages) {
    await page.goto(`/${hash}`)
    await page.waitForLoadState('networkidle')
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, hash).toBe(0)
  }
})
