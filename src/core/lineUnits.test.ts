import { expect, it } from 'vitest'
import { lineUnits } from './lineUnits'
import { splitChars } from './practiceText'

const units = (text: string) => {
  const chars = splitChars(text)
  return lineUnits(chars).map(({ start, end }) => chars.slice(start, end).join(''))
}

it('标点不会单独落到行首，左引号不会落到行尾', () => {
  expect(units('明月光，')).toEqual(['明', '月', '光，'])
  expect(units('他问：“走吗？”我')).toEqual(['他', '问：', '“走', '吗？”', '我'])
  expect(units('天——很……')).toEqual(['天——', '很……'])
  expect(units('')).toEqual([])
})

it('中文里的英文单词和数字不拆开', () => {
  expect(units('在2024年用VS Code。')).toEqual(['在', '2024', '年', '用', 'VS', ' ', 'Code。'])
})
