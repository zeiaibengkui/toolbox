import Badge from 'react-bootstrap/Badge'
import Card from 'react-bootstrap/Card'
import Col from 'react-bootstrap/Col'
import Row from 'react-bootstrap/Row'
import { Link } from 'react-router'
import { usePageMeta } from '../hooks/usePageMeta'

const TOOLS = [
  {
    icon: 'bi-code-square',
    category: '文本工具',
    title: 'Base64 编码 / 解码',
    description: '转换 UTF-8 文本和文件内容，可选择输出 Base64 Data URL。',
    to: '/tools/base64',
  },
  {
    icon: 'bi-arrow-left-right',
    category: '文本工具',
    title: '编码转换',
    description: '检测文件编码，支持 UTF-8、GBK、Big5、Shift_JIS 等常用编码。',
    to: '/tools/encoding',
  },
  {
    icon: 'bi-wrench-adjustable-circle',
    category: '文本工具',
    title: '乱码修复',
    description: '修复 UTF-8 被误读为传统编码后产生的常见 Mojibake 乱码。',
    to: '/tools/mojibake',
  },
  {
    icon: 'bi-code-slash',
    category: '编程工具',
    title: 'C/C++在线编译器 & IDE',
    description:
      '使用 CodeMirror 编写 C/C++ 代码，支持多个测试点的 OI 风格自动评测。',
    to: '/tools/cpp-ide',
  },
  {
    icon: 'bi-window',
    category: 'Web 工具',
    title: 'HTML 在线编辑预览',
    description:
      '使用 CodeMirror 编辑 HTML、CSS 和 JavaScript，通过沙箱 iframe 实时预览页面。',
    to: '/tools/html-playground',
  },
  {
    icon: 'bi-bootstrap',
    category: 'Web 工具',
    title: 'Bootstrap 5 组件速查',
    description: '查找常用组件、工具类和 HTML 示例，并快速复制代码片段。',
    to: '/tools/bootstrap-reference',
  },
] as const

function HomePage() {
  usePageMeta(
    '春之泉的在线工具箱 - 免费在线实用工具',
    '春之泉的在线工具箱是一个简单、安全的中文在线工具箱，提供 Base64、字符编码转换、乱码修复、C/C++ 在线编译和 HTML 在线预览等实用功能。',
  )

  return (
    <div>
      <div className="mb-4">
        <Badge bg="primary" className="mb-3">
          浏览器本地处理
        </Badge>
        <h1 className="display-5 fw-semibold mb-3">春之泉的在线工具箱</h1>
        <p className="lead text-body-secondary mb-0">
          简单、快速的中文在线工具集合。无需安装软件，输入内容只会在当前浏览器中处理。
        </p>
      </div>

      <Row className="g-4">
        {TOOLS.map((tool) => (
          <Col key={tool.to} md={6} xl={4}>
            <Card className="shadow-sm h-100">
              <Card.Body className="p-4 d-flex flex-column">
                <i
                  className={`bi ${tool.icon} fs-3 text-primary mb-3`}
                  aria-hidden="true"
                />
                <p className="small text-primary fw-semibold mb-1">
                  {tool.category}
                </p>
                <h2 className="h5 mb-2">{tool.title}</h2>
                <p className="text-body-secondary mb-4">{tool.description}</p>
                <Link
                  className="btn btn-outline-primary mt-auto align-self-start"
                  to={tool.to}
                >
                  打开工具
                </Link>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  )
}

export default HomePage
