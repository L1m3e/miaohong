import { Link } from 'react-router'
import type { ZhContent } from '../core/content'
import { languageOf, type OwnText } from '../core/ownText'
import { drawEn, drawZh, otherPoem, ownTextRound, type EnKind, type ZhKind } from '../core/round'
import { PracticeOptions } from '../practice/PracticeOptions'
import { Rounds } from '../practice/Rounds'
import { loadContent, useContent } from '../practice/useContent'
import { listTexts, useLive } from '../store/db'
import { updateSettings, useSettings, type Settings } from '../store/settings'

export function PracticePage() {
  const settings = useSettings()
  const { language, zhKind, enKind } = settings
  return (
    <div className="flex flex-1 flex-col pt-8">
      <h1 className="sr-only">练习</h1>
      {(language === 'zh' ? zhKind : enKind) === 'texts' ? (
        <OwnTextPractice key={language} settings={settings} />
      ) : language === 'zh' ? (
        <ZhPractice settings={settings} kind={zhKind as ZhKind} />
      ) : (
        <EnPractice settings={settings} kind={enKind as EnKind} />
      )}
    </div>
  )
}

function ZhPractice({ settings, kind }: { settings: Settings; kind: ZhKind }) {
  const content = useContent(loadContent.zh)
  const { level, poem, pinyin } = settings
  const loaded = content !== null && content !== 'failed'
  return (
    <>
      <PracticeOptions settings={settings}>
        {kind === 'poems' && <PoemSelect poems={loaded ? content.poems : []} value={poem} />}
      </PracticeOptions>
      {content === 'failed' && <Notice>内容没有加载成功。请检查网络，然后刷新页面。</Notice>}
      {loaded && (
        <Rounds
          key={kind === 'words' ? `words-${level}` : kind}
          selection={kind === 'poems' ? poem : ''}
          draw={(previous) => drawZh(content, { kind, level, poem }, Math.random, previous)}
          onNext={kind === 'poems' ? () => updateSettings({ poem: otherPoem(content, poem, Math.random) }) : undefined}
          nextLabel={{ poems: '换一首', sentences: '换几句', words: '换一组词' }[kind]}
          pinyinMode={pinyin}
        />
      )}
    </>
  )
}

function EnPractice({ settings, kind }: { settings: Settings; kind: EnKind }) {
  const content = useContent(loadContent.en)
  const { level } = settings
  const loaded = content !== null && content !== 'failed'
  return (
    <>
      <PracticeOptions settings={settings} />
      {content === 'failed' && <Notice>内容没有加载成功。请检查网络，然后刷新页面。</Notice>}
      {loaded && (
        <Rounds
          key={kind === 'words' ? `words-${level}` : kind}
          selection=""
          draw={(previous) => drawEn(content, { kind, level }, Math.random, previous)}
          nextLabel={{ sentences: '换一篇', words: '换一组词' }[kind]}
          pinyinMode="never"
        />
      )}
    </>
  )
}

function OwnTextPractice({ settings }: { settings: Settings }) {
  const { language, pinyin } = settings
  const setting = language === 'zh' ? 'zhText' : 'enText'
  const all = useLive(listTexts)
  const texts = Array.isArray(all) ? all.filter(({ form }) => languageOf(form) === language) : []
  const index = Math.max(0, texts.findIndex(({ id }) => id === settings[setting]))
  const text = texts[index]
  const choose = (id: string) => updateSettings({ [setting]: id })
  return (
    <>
      <PracticeOptions settings={settings}>
        {text && <TextSelect texts={texts} value={text.id} onChange={choose} />}
      </PracticeOptions>
      {all === 'failed' && <Notice>读不到你的文本，浏览器可能不允许这个网站保存数据。</Notice>}
      {Array.isArray(all) && !text && (
        <Notice>
          还没有{language === 'zh' ? '中文' : '英文'}文本。
          <Link to="/texts/new" className="border-b border-ink">
            添加一篇
          </Link>
        </Notice>
      )}
      {text && (
        <Rounds
          selection={`${text.id} ${text.updatedAt}`}
          draw={() => ownTextRound(text)}
          onNext={() => choose(texts[(index + 1) % texts.length]!.id)}
          nextLabel={texts.length > 1 ? '下一篇' : null}
          pinyinMode={pinyin}
        />
      )}
    </>
  )
}

function PoemSelect({ poems, value }: { poems: ZhContent['poems']; value: string }) {
  return (
    <select
      aria-label="选一首诗词"
      value={value}
      onChange={(event) => updateSettings({ poem: event.target.value })}
      className="content-select"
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
  )
}

interface TextSelectProps {
  texts: readonly OwnText[]
  value: string
  onChange: (id: string) => void
}

function TextSelect({ texts, value, onChange }: TextSelectProps) {
  return (
    <select aria-label="选一篇文本" value={value} onChange={(event) => onChange(event.target.value)} className="content-select">
      {texts.map(({ id, title }) => (
        <option key={id} value={id}>
          {title}
        </option>
      ))}
    </select>
  )
}

function Notice({ children }: { children: React.ReactNode }) {
  return <p className="mt-12 text-[17px]">{children}</p>
}
