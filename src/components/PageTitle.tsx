import type { ReactNode } from 'react'

/** 页面的大标题，右边可以放一个按钮或链接 */
export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 pt-12 pb-8">
      <h1 className="font-hanzi text-4xl font-medium tracking-wide sm:text-5xl">{title}</h1>
      {children}
    </div>
  )
}
