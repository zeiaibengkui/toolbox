import defaultBootstrapExample from '../assets/default-playground.html?raw'
import { usePageMeta } from '../hooks/usePageMeta'

function BootstrapReferencePage() {
  usePageMeta(
    'Bootstrap 5 组件速查 - 完整组件示例',
    'Bootstrap 5 组件速查页面，包含导航、按钮、卡片、表单、表格、进度、折叠面板、提示框和弹窗等完整示例。',
  )

  return (
    <iframe
      title="Bootstrap 5 组件速查示例"
      srcDoc={defaultBootstrapExample}
      sandbox="allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox"
      className="w-100 vh-100"
    />
  )
}

export default BootstrapReferencePage
