import { Link } from 'react-router'
import { usePageMeta } from '../hooks/usePageMeta'

function NotFoundPage() {
  usePageMeta(
    '页面不存在',
    '未找到请求的页面，请返回 Spring\'s Online Toolbox 首页。',
    true,
  )

  return (
    <div className="text-center py-5">
      <p className="display-5 fw-semibold mb-2">404</p>
      <h1 className="h2 mb-3">页面不存在</h1>
      <p className="text-body-secondary mb-4">
        你访问的页面不存在，或者链接可能已经更改。
      </p>
      <Link className="btn btn-primary" to="/">
        返回首页
      </Link>
    </div>
  )
}

export default NotFoundPage
