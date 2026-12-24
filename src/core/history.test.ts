import { expect, it } from 'vitest'
import { axisTicks, rollingScores, totalScore } from './history'
import { charsPerMinute } from './score'

const score = (seconds: number, correct: number) => ({ ms: seconds * 1000, correct, inputs: correct, wrongs: 1 })

it('几轮合起来：总字数除以总用时，不是速度的平均', () => {
  const total = totalScore([score(60, 60), score(180, 60)])
  expect(total).toEqual({ ms: 240_000, correct: 120, inputs: 120, wrongs: 2 })
  expect(charsPerMinute(total)).toBe(30)
  expect(totalScore([])).toEqual({ ms: 0, correct: 0, inputs: 0, wrongs: 0 })
})

it('变化曲线：每一轮和前面几轮合起来', () => {
  const speeds = rollingScores([score(60, 10), score(60, 20), score(60, 30), score(60, 40)], 3).map(charsPerMinute)
  expect(speeds).toEqual([10, 15, 20, 30])
})

it.each([
  [32, 58, [30, 40, 50, 60]],
  [0, 0, [0, 1]],
  [41, 43, [41, 42, 43]],
  [50, 50, [50, 51]],
  [12, 640, [0, 200, 400, 600, 800]],
])('刻度 %d 到 %d', (min, max, ticks) => expect(axisTicks(min, max)).toEqual(ticks))
