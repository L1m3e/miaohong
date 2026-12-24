import { useCallback, type ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useParams } from 'react-router'
import type { OwnText } from '../core/ownText'
import { getText, useLive } from '../store/db'
import { PinyinEditor } from '../texts/PinyinEditor'
import { TextEditor } from '../texts/TextEditor'
import { TextList } from '../texts/TextList'

export function TextsPage() {
  return (
    <Routes>
      <Route index element={<TextList />} />
      <Route path="new" element={<TextEditor text={null} />} />
      <Route path=":id" element={<OneText>{(text) => <TextEditor text={text} />}</OneText>} />
      <Route
        path=":id/pinyin"
        element={<OneText>{(text) => (text.form === 'en' ? <Navigate to="/texts" replace /> : <PinyinEditor text={text} />)}</OneText>}
      />
      <Route path="*" element={<Navigate to="/texts" replace />} />
    </Routes>
  )
}

/** 按地址里的 id 读出一篇文本 */
function OneText({ children }: { children: (text: OwnText) => ReactNode }) {
  const { id = '' } = useParams()
  const text = useLive(useCallback(() => getText(id), [id]))
  if (text === undefined) return null
  if (text === null || text === 'failed') {
    return (
      <p className="pt-12 text-[17px]">
        找不到这篇文本，可能已经删除了。
        <Link to="/texts" className="border-b border-ink">
          回到我的文本
        </Link>
      </p>
    )
  }
  return children(text)
}
