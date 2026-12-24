import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { BackupReminder } from '../backup/BackupReminder'
import { mainButton, textButton } from '../components/buttonStyles'
import { PageTitle } from '../components/PageTitle'
import { languageOf, type OwnText } from '../core/ownText'
import { formatDate } from '../practice/format'
import { deleteText, listTexts, useLive } from '../store/db'
import { updateSettings } from '../store/settings'
import { formNames } from './forms'

function lengthOf({ form, content }: OwnText): string {
  if (form === 'en') return `${content.match(/[\p{L}\p{N}]+(?:['.-][\p{L}\p{N}]+)*/gu)?.length ?? 0} 词`
  return `${content.replaceAll(/\s/g, '').length} 字`
}

export function TextList() {
  const texts = useLive(listTexts)
  return (
    <>
      <PageTitle title="我的文本">
        <Link to="/texts/new" className={mainButton}>
          添加文本
        </Link>
      </PageTitle>
      {texts === 'failed' && <p>读不到你的文本，浏览器可能不允许这个网站保存数据。</p>}
      {Array.isArray(texts) && texts.length === 0 && (
        <p className="max-w-[28em] text-[17px] leading-relaxed text-muted">
          把自己的作文、文章或者古诗放进来，拿来练打字。可以直接粘贴，也可以导入 .txt 文件。
        </p>
      )}
      {Array.isArray(texts) && texts.length > 0 && (
        <>
          <BackupReminder minTexts={1} />
          <ul className="border-t border-rule">
            {texts.map((text) => (
              <TextItem key={text.id} text={text} />
            ))}
          </ul>
        </>
      )}
    </>
  )
}

function TextItem({ text }: { text: OwnText }) {
  const { id, title, form, updatedAt } = text
  const [deleting, setDeleting] = useState(false)
  const navigate = useNavigate()

  const practice = () => {
    updateSettings(
      languageOf(form) === 'zh'
        ? { language: 'zh', zhKind: 'texts', zhText: id }
        : { language: 'en', enKind: 'texts', enText: id },
    )
    void navigate('/')
  }

  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-b border-rule py-5">
      <div className="min-w-0">
        <h2 className={`truncate text-xl ${form === 'en' ? 'font-latin' : 'font-hanzi'}`}>{title}</h2>
        <p className="mt-1 text-[15px] text-muted tabular-nums">
          {formNames[form]} · {lengthOf(text)} · {formatDate(updatedAt)}
        </p>
      </div>
      {deleting ? (
        <div className="flex items-baseline gap-6 text-[15px]">
          <span>删除以后不能恢复。</span>
          <button type="button" className={`${textButton} text-cinnabar`} onClick={() => void deleteText(id)}>
            删除
          </button>
          <button type="button" className={textButton} onClick={() => setDeleting(false)}>
            取消
          </button>
        </div>
      ) : (
        <div className="flex items-baseline gap-6 text-[15px]">
          <button type="button" className={textButton} onClick={practice}>
            练习
          </button>
          <Link to={`/texts/${id}`} className={textButton}>
            修改
          </Link>
          {form !== 'en' && (
            <Link to={`/texts/${id}/pinyin`} className={textButton}>
              拼音
            </Link>
          )}
          <button type="button" className={textButton} onClick={() => setDeleting(true)}>
            删除
          </button>
        </div>
      )}
    </li>
  )
}
