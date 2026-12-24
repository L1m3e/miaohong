import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { pages } from '../pages'
import { SiteTitle } from './SiteTitle'

const build = document.querySelector<HTMLMetaElement>('meta[name="build"]')?.content

export function Layout() {
  const { pathname } = useLocation()

  useEffect(() => {
    const page = pages.find(({ path, nested }) => path === pathname || (nested && pathname.startsWith(`${path}/`)))
    document.title = page && page.path !== '/' ? `${page.label} · 描红` : '描红'
  }, [pathname])

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 sm:px-10">
      <header className="site-header flex items-end justify-between border-b border-rule pt-5 pb-4">
        <SiteTitle />
        <nav aria-label="主导航">
          <ul className="flex gap-4 text-[15px] sm:gap-8">
            {pages.map(({ path, label }) => (
              <li key={path}>
                <NavLink
                  to={path}
                  className={({ isActive }) =>
                    `border-b py-1 transition-colors ${
                      isActive
                        ? 'border-ink text-ink'
                        : 'border-transparent text-muted hover:border-rule hover:text-ink'
                    }`
                  }
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>

      <footer className="site-footer flex flex-wrap justify-between gap-x-8 gap-y-1 border-t border-rule py-5 text-[13px] text-muted">
        <p>成绩和文本只保存在你自己的浏览器里。</p>
        {build && <p className="tabular-nums">版本 {build}</p>}
      </footer>
    </div>
  )
}
