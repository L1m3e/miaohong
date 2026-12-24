import type { ComponentType } from 'react'
import { AppearancePage } from './AppearancePage'
import { HistoryPage } from './HistoryPage'
import { PracticePage } from './PracticePage'
import { TextsPage } from './TextsPage'

interface Page {
  path: string
  label: string
  /** 下面还有别的地址，例如 /texts/new */
  nested?: boolean
  Component: ComponentType
}

/** 导航、路由和网页标题都从这份列表生成。 */
export const pages: Page[] = [
  { path: '/', label: '练习', Component: PracticePage },
  { path: '/texts', label: '我的文本', nested: true, Component: TextsPage },
  { path: '/history', label: '成绩', Component: HistoryPage },
  { path: '/appearance', label: '外观', Component: AppearancePage },
]
