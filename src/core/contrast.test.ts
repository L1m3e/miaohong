import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrast } from './contrast'

describe('contrast', () => {
  it('黑白是 21，同色是 1，和顺序无关', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21)
    expect(contrast('#ffffff', '#000000')).toBeCloseTo(21)
    expect(contrast('#f6f2ea', '#f6f2ea')).toBeCloseTo(1)
  })

  it('和 WCAG 的参考值一致：#767676 在白底上刚好过 4.5', () => {
    expect(contrast('#767676', '#ffffff')).toBeCloseTo(4.54, 2)
    expect(contrast('#777777', '#ffffff')).toBeLessThan(4.5)
  })

  it('格式不对时报错', () => {
    expect(() => contrast('red', '#ffffff')).toThrow('#rrggbb')
  })
})

describe('默认主题看得清', () => {
  const css = readFileSync(new URL('../styles/theme.css', import.meta.url), 'utf8')
  const color = (name: string) => {
    const value = new RegExp(`--${name}: (#[\\da-f]{6});`).exec(css)?.[1]
    if (!value) throw new Error(`theme.css 里没有 --${name}`)
    return value
  }

  it.each([
    // [文字, 背景, 最低对比度]。范字只用于大号文字，标准是 3。
    ['ink', 'paper', 7],
    ['ink-muted', 'paper', 4.5],
    ['cinnabar', 'paper', 4.5],
    ['ink-template', 'paper', 3],
    ['ink-template', 'wash', 3],
  ])('%s 在 %s 上至少 %s', (text, background, minimum) => {
    expect(contrast(color(text), color(background))).toBeGreaterThanOrEqual(minimum)
  })

  it('打过的字和没打的字，明暗差别足够大', () => {
    expect(contrast(color('ink'), color('ink-template'))).toBeGreaterThanOrEqual(3)
  })
})
