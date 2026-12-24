import { expect, it } from 'vitest'
import { parsePinyin } from './syllable'

it.each([
  ['zhao1', 'zhāo'],
  ['zhāo', 'zhāo'],
  [' Huan2 ', 'huán'],
  ['lv4', 'lǜ'],
  ['lüe4', 'lüè'],
  ['lü', 'lü'],
  ['lv', 'lü'],
  ['gui1', 'guī'],
  ['liu2', 'liú'],
  ['zhou1', 'zhōu'],
  ['xiong2', 'xióng'],
  ['er2', 'ér'],
  ['de', 'de'],
  ['de5', 'de'],
])('%s 写成 %s', (input, expected) => expect(parsePinyin(input)).toBe(expected))

it.each(['', '1', 'zh', 'hello', '朝', 'zhao1 ci2', 'zhao9'])('"%s" 不是拼音', (input) => expect(parsePinyin(input)).toBeNull())
