import { lazy, Suspense, type ReactNode } from 'react'
import Spinner from 'react-bootstrap/Spinner'
import { Route, Routes } from 'react-router'
import SiteLayout from './components/SiteLayout'
import Base64ToolPage from './pages/Base64ToolPage'
import HomePage from './pages/HomePage'
import NotFoundPage from './pages/NotFoundPage'

const EncodingConverterPage = lazy(
  () => import('./pages/EncodingConverterPage'),
)
const MojibakeRepairPage = lazy(() => import('./pages/MojibakeRepairPage'))
const CppJudgePage = lazy(() => import('./pages/CppJudgePage'))
const HtmlPlaygroundPage = lazy(() => import('./pages/HtmlPlaygroundPage'))
const BootstrapReferencePage = lazy(
  () => import('./pages/BootstrapReferencePage'),
)

function LazyPage({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="d-flex align-items-center gap-2 text-body-secondary py-5">
          <Spinner animation="border" size="sm" />
          <span>正在加载工具</span>
        </div>
      }
    >
      {children}
    </Suspense>
  )
}

function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="tools/base64" element={<Base64ToolPage />} />
        <Route
          path="tools/encoding"
          element={
            <LazyPage>
              <EncodingConverterPage />
            </LazyPage>
          }
        />
        <Route
          path="tools/mojibake"
          element={
            <LazyPage>
              <MojibakeRepairPage />
            </LazyPage>
          }
        />
        <Route
          path="tools/cpp-ide"
          element={
            <LazyPage>
              <CppJudgePage />
            </LazyPage>
          }
        />
        <Route
          path="tools/html-playground"
          element={
            <LazyPage>
              <HtmlPlaygroundPage />
            </LazyPage>
          }
        />
        <Route
          path="tools/bootstrap-reference"
          element={
            <LazyPage>
              <BootstrapReferencePage />
            </LazyPage>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App
