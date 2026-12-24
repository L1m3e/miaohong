import { expect, it } from 'vitest'
import { createText } from './practiceText'
import { commonMistakes } from './score'
import { createSession, reduce, type Action } from './session'

const commit = (text: string): Action => ({ type: 'commit', text, direct: true, at: 0 })
const back: Action = { type: 'delete', unit: 'char', at: 0 }

it('最常打错的字：改对了的也算，次数多的在前', () => {
  const actions = [commit('nst'), back, back, commit('xt'), back, back, commit('et tasa')]
  const { text, typed, commits } = actions.reduce(reduce, createSession(createText('en', ['net test'])))
  expect(typed.join('')).toBe('net tasa')
  expect(commonMistakes(text, commits)).toEqual([
    { expected: 'e', count: 3, typed: ['s', 'x', 'a'] },
    { expected: 't', count: 1, typed: ['a'] },
  ])
  expect(commonMistakes(text, commits, 1)).toHaveLength(1)
})
