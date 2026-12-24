import { OptionGroup } from '../components/OptionGroup'
import type { Poem } from '../core/content'
import { updateSettings, type Settings } from '../store/settings'

const languages = [
  { value: 'zh', label: '中文' },
  { value: 'en', label: '英文' },
] as const

const zhKinds = [
  { value: 'poems', label: '诗词' },
  { value: 'sentences', label: '句子' },
  { value: 'words', label: '词汇' },
] as const

const enKinds = [
  { value: 'sentences', label: '短文' },
  { value: 'words', label: '单词' },
] as const

const levels = [
  { value: 'easy', label: '简单' },
  { value: 'medium', label: '中等' },
  { value: 'hard', label: '困难' },
] as const

const pinyinModes = [
  { value: 'always', label: '一直显示' },
  { value: 'on-error', label: '打错才显示' },
  { value: 'never', label: '不显示' },
] as const

interface PracticeOptionsProps {
  settings: Settings
  /** 还没加载好时是空的 */
  poems: readonly Poem[]
}

export function PracticeOptions({ settings, poems }: PracticeOptionsProps) {
  const { language, zhKind, enKind, level, pinyin, poem } = settings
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
        {zh && zhKind === 'poems' && (
          <select
            aria-label="选一首诗词"
            value={poem}
            onChange={(event) => updateSettings({ poem: event.target.value })}
            className="poem-select"
          >
            {['唐', '宋'].map((dynasty) => (
              <optgroup key={dynasty} label={dynasty === '唐' ? '唐诗' : '宋词'}>
                {poems
                  .filter((item) => item.dynasty === dynasty)
                  .map(({ title, author }) => (
                    <option key={title} value={title}>
                      {title}（{author}）
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        )}
      </div>
    </div>
  )
}
