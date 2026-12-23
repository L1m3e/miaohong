interface EmptyPageProps {
  title: string
  children: string
}

/** 还没有内容的页面：一个大标题和一句说明。 */
export function EmptyPage({ title, children }: EmptyPageProps) {
  return (
    <div className="pt-20 pb-24 sm:pt-32">
      <h1 className="font-hanzi text-5xl font-medium tracking-wide sm:text-6xl">{title}</h1>
      <p className="mt-8 max-w-[26em] text-[17px] leading-relaxed text-muted">{children}</p>
    </div>
  )
}
