import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { axisTicks, rollingScores, type PracticeResult } from '../core/history'
import type { Language } from '../core/practiceText'
import { speed } from '../core/score'
import { formatAccuracy, formatDate, formatDateTime, formatSpeed, speedUnit } from '../practice/format'
import { contentName } from './contentName'

/** 曲线上每一点是最近几轮合起来的速度 */
const WINDOW = 5
const HEIGHT = 260
const MARGIN = { top: 16, right: 44, bottom: 30, left: 40 }

interface SpeedChartProps {
  /** 按时间从早到晚，至少两轮 */
  results: readonly PracticeResult[]
  language: Language
}

export function SpeedChart({ results, language }: SpeedChartProps) {
  const [width, setWidth] = useState(0)
  const [active, setActive] = useState<number | null>(null)
  const frameRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width))
    observer.observe(frameRef.current!)
    return () => observer.disconnect()
  }, [])

  const speeds = results.map((result) => speed(result, language))
  const rolling = rollingScores(results, WINDOW).map((score) => speed(score, language))
  const ticks = axisTicks(Math.min(...speeds), Math.max(...speeds))
  const [low, high] = [ticks[0]!, ticks.at(-1)!]

  const plotWidth = width - MARGIN.left - MARGIN.right
  const last = results.length - 1
  // 按轮次排开，不按日期。一天练很多轮时，按日期会挤在一起。
  const x = (index: number) => MARGIN.left + (index / last) * plotWidth
  const y = (value: number) => HEIGHT - MARGIN.bottom - ((value - low) / (high - low)) * (HEIGHT - MARGIN.top - MARGIN.bottom)

  // 横轴标日期。同一天的只标一次。
  const labelCount = Math.max(2, Math.min(6, Math.floor(plotWidth / 110)))
  const labels = Array.from({ length: labelCount }, (_, step) => Math.round((step / (labelCount - 1)) * last))
    .map((index) => ({ index, text: formatDate(results[index]!.at) }))
    .filter(({ text }, step, all) => step === 0 || text !== all[step - 1]!.text)

  const follow = (event: PointerEvent) => {
    const { left } = frameRef.current!.getBoundingClientRect()
    const index = Math.round(((event.clientX - left - MARGIN.left) / plotWidth) * last)
    setActive(Math.max(0, Math.min(last, index)))
  }

  const shown = active === null ? null : results[active]
  return (
    <figure>
      <figcaption className="mb-3 text-[15px] text-muted">
        每个点是一轮的速度（{speedUnit(language)}），线是最近 {WINDOW} 轮合起来的速度
      </figcaption>
      <div
        ref={frameRef}
        className="speed-chart"
        style={{ height: HEIGHT }}
        onPointerMove={follow}
        onPointerDown={follow}
        onPointerLeave={() => setActive(null)}
      >
        {/* 看不见的滑块：用键盘的方向键也能一轮一轮地看 */}
        <input
          type="range"
          className="sr-only"
          aria-label="一轮一轮地看速度"
          min={0}
          max={last}
          value={active ?? last}
          aria-valuetext={shown ? `${formatDateTime(shown.at)}，${formatSpeed(shown, language)}` : undefined}
          onChange={(event) => setActive(Number(event.target.value))}
          onFocus={() => setActive(last)}
          onBlur={() => setActive(null)}
        />
        {width > 0 && (
          <svg width={width} height={HEIGHT} aria-hidden="true">
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(tick)} y2={y(tick)} className="chart-grid" />
                <text x={MARGIN.left - 10} y={y(tick)} dy="0.35em" textAnchor="end">
                  {tick}
                </text>
              </g>
            ))}
            {labels.map(({ index, text }) => (
              <text key={index} x={x(index)} y={HEIGHT - 6} textAnchor={index === 0 ? 'start' : index === last ? 'end' : 'middle'}>
                {text}
              </text>
            ))}
            {active !== null && (
              <line x1={x(active)} x2={x(active)} y1={MARGIN.top} y2={HEIGHT - MARGIN.bottom} className="chart-crosshair" />
            )}
            {results.map(({ id }, index) => (
              <circle key={id} cx={x(index)} cy={y(speeds[index]!)} r={results.length > 100 ? 2.5 : 4} className="chart-dot" data-active={index === active || undefined} />
            ))}
            <polyline points={rolling.map((value, index) => `${x(index)},${y(value)}`).join(' ')} className="chart-line" />
            <text x={x(last) + 10} y={y(rolling[last]!)} dy="0.35em" className="chart-end">
              {Math.round(rolling[last]!)}
            </text>
          </svg>
        )}
        {shown && active !== null && (
          <div
            className="chart-tooltip"
            style={x(active) < width / 2 ? { left: x(active) + 12 } : { right: width - x(active) + 12 }}
          >
            <strong>{formatSpeed(shown, language)}</strong>
            <span>正确率 {formatAccuracy(shown)}</span>
            <span>{contentName(shown)}</span>
            <span>{formatDateTime(shown.at)}</span>
          </div>
        )}
      </div>
    </figure>
  )
}
