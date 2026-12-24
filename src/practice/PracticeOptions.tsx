import type { ReactNode } from 'react'
import { OptionGroup } from '../components/OptionGroup'
import { updateSettings, type Settings } from '../store/settings'
import { kindNames, levelNames, toOptions } from './labels'

const languages = toOptions({ zh: '中文', en: '英文' })
const pinyinModes = toOptions({ always: '一直显示', 'on-error': '打错才显示', never: '不显示' })
const levels = toOptions(levelNames)
const zhKinds = toOptions<Settings['zhKind']>(kindNames.zh)
const enKinds = toOptions<Settings['enKind']>(kindNames.en)

interface PracticeOptionsProps {
  settings: Settings
  /** 选某一首诗词，或者某一篇自己的文本 */
  children?: ReactNode
}

export function PracticeOptions({ settings, children }: PracticeOptionsProps) {
  const { language, zhKind, enKind, level, pinyin } = settings
  const zh = language === 'zh'
  return (
    <div className="practice-options flex flex-col gap-y-2 text-[15px]">
      <div className="flex flex-wrap justify-between gap-x-10 gap-y-2">
        <OptionGroup label="语言" options={languages} value={language} onChange={(value) => updateSettings({ language: value })} />
        {zh && (
          <OptionGroup
            label="拼音"
            showLabel
            options={pinyinModes}
            value={pinyin}
            onChange={(value) => updateSettings({ pinyin: value })}
          />
        )}
      </div>
      <div className="flex flex-wrap items-baseline gap-x-10 gap-y-2">
        {zh ? (
          <OptionGroup label="内容" options={zhKinds} value={zhKind} onChange={(value) => updateSettings({ zhKind: value })} />
        ) : (
          <OptionGroup label="内容" options={enKinds} value={enKind} onChange={(value) => updateSettings({ enKind: value })} />
        )}
        {(zh ? zhKind : enKind) === 'words' && (
          <OptionGroup label="难度" showLabel options={levels} value={level} onChange={(value) => updateSettings({ level: value })} />
        )}
        {children}
      </div>
    </div>
  )
}
