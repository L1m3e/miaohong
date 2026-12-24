import { lazy, Suspense } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { pages } from './pages'

// 事件录制页只在开发时存在，build 时整段会被去掉。
const RecorderPage = import.meta.env.DEV ? lazy(() => import('./dev/recorder/RecorderPage')) : null

export function App() {
  return (
    // 服务器只返回静态文件，没有前端路由回退，所以必须用 hash 路由。
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          {pages.map(({ path, nested, Component }) => (
            <Route key={path} path={nested ? `${path}/*` : path} element={<Component />} />
          ))}
          {RecorderPage && (
            <Route
              path="/dev/recorder"
              element={
                <Suspense>
                  <RecorderPage />
                </Suspense>
              }
            />
          )}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
