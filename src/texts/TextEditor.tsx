import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { mainButton, textButton } from '../components/buttonStyles'
import { OptionGroup } from '../components/OptionGroup'
import { PageTitle } from '../components/PageTitle'
import { defaultTitle, guessForm, tidyText, type OwnText, type TextForm } from '../core/ownText'
import { toOptions } from '../practice/labels'
import { addText, editText } from '../store/db'
import { decodeText } from './decodeText'
import { formNames } from './forms'

/** 太长的文本打字时会变慢，而且一轮要打完全文 */
const MAX_LENGTH = 20_000

const forms = toOptions(formNames)
const field = 'w-full border border-rule bg-transparent px-4 py-3 focus-visible:outline-offset-0'

/** 添加（text 是 null）或者修改一篇文本 */
export function TextEditor({ text }: { text: OwnText | null }) {
  const [title, setTitle] = useState(text?.title ?? '')
  const [content, setContent] = useState(text?.content ?? '')
  // 用户自己选过类型以后就不再猜
  const [chosenForm, setChosenForm] = useState<TextForm | null>(text?.form ?? null)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const form = chosenForm ?? guessForm(content)

  const readFile = async (file: File) => {
    // 一个汉字在 UTF-8 里是 3 个字节，超过这个大小肯定超出字数
    if (file.size > MAX_LENGTH * 4) {
      setError(`文件太大了，一篇最多 ${MAX_LENGTH} 个字。`)
      return
    }
    setContent(decodeText(new Uint8Array(await file.arrayBuffer())))
    setTitle(file.name.replace(/\.txt$/i, ''))
    setError('')
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    const tidied = tidyText(content, form)
    if (tidied === '') return setError('还没有内容。')
    if (tidied.length > MAX_LENGTH) return setError(`太长了，一篇最多 ${MAX_LENGTH} 个字，现在有 ${tidied.length} 个。可以分成几篇。`)
    const draft = { title: title.trim() || defaultTitle(tidied), form, content: tidied }
    try {
      await (text ? editText(text, draft) : addText(draft))
      void navigate('/texts')
    } catch {
      setError('没有保存成功，浏览器可能不允许这个网站保存数据，或者空间不够了。')
    }
  }

  return (
    <form onSubmit={(event) => void save(event)} className="flex flex-col gap-6 pb-16">
      <PageTitle title={text ? '修改文本' : '添加文本'} />
      <label className="flex flex-col gap-2">
        <span className="text-[15px] text-muted">标题（可以不填）</span>
        <input value={title} onChange={(event) => setTitle(event.target.value)} className={`${field} text-[17px]`} />
      </label>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 text-[15px]">
          <label htmlFor="text-content" className="text-muted">
            内容
          </label>
          <button type="button" className={textButton} onClick={() => fileRef.current!.click()}>
            导入 .txt 文件
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".txt,text/plain"
            hidden
            aria-label="选择 .txt 文件"
            onChange={(event) => {
              const file = event.target.files?.[0]
              // 清空以后，再选同一个文件也能触发
              event.target.value = ''
              if (file) void readFile(file)
            }}
          />
        </div>
        <textarea
          id="text-content"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          spellCheck={false}
          className={`${field} min-h-[45vh] text-[17px] leading-relaxed ${form === 'en' ? 'font-latin' : ''}`}
        />
      </div>
      {content.trim() !== '' && (
        <div className="flex flex-col gap-2 text-[15px]">
          <OptionGroup label="类型" showLabel options={forms} value={form} onChange={setChosenForm} />
          <p className="max-w-[44em] leading-relaxed text-muted">
            {form === 'zh-verse' ? '每个逗号、句号分一组。' : '每句话分一组。'}换行不用打。保存时会去掉多余的空行和空格
            {form === 'en' && '，把弯引号、长横线和全角标点换成键盘上能直接打的'}。
          </p>
        </div>
      )}
      <p role="alert" className="text-cinnabar empty:hidden">
        {error}
      </p>
      <div className="flex items-baseline gap-8">
        <button type="submit" className={mainButton}>
          保存
        </button>
        <Link to="/texts" className={textButton}>
          取消
        </Link>
      </div>
    </form>
  )
}
