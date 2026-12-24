import { drawEn, drawZh, otherPoem } from '../core/round'
import { useContent, loadContent } from '../practice/useContent'
import { PracticeOptions } from '../practice/PracticeOptions'
import { Rounds } from '../practice/Rounds'
import { updateSettings, useSettings, type Settings } from '../store/settings'

export function PracticePage() {
  const settings = useSettings()
  return (
    <div className="flex flex-1 flex-col pt-8">
      <h1 className="sr-only">练习</h1>
      {settings.language === 'zh' ? <ZhPractice settings={settings} /> : <EnPractice settings={settings} />}
    </div>
  )
}

function ZhPractice({ settings }: { settings: Settings }) {
  const content = useContent(loadContent.zh)
  const { zhKind: kind, level, poem, pinyin } = settings
  const loaded = content !== null && content !== 'failed'
  return (
    <>
      <PracticeOptions settings={settings} poems={loaded ? content.poems : []} />
      {content === 'failed' && <LoadFailed />}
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

function EnPractice({ settings }: { settings: Settings }) {
  const content = useContent(loadContent.en)
  const { enKind: kind, level } = settings
  const loaded = content !== null && content !== 'failed'
  return (
    <>
      <PracticeOptions settings={settings} poems={[]} />
      {content === 'failed' && <LoadFailed />}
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

function LoadFailed() {
  return <p className="mt-12">内容没有加载成功。请检查网络，然后刷新页面。</p>
}
