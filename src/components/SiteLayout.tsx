import { useEffect, useState } from 'react'
import Button from 'react-bootstrap/Button'
import Collapse from 'react-bootstrap/Collapse'
import Container from 'react-bootstrap/Container'
import Form from 'react-bootstrap/Form'
import Nav from 'react-bootstrap/Nav'
import Navbar from 'react-bootstrap/Navbar'
import Offcanvas from 'react-bootstrap/Offcanvas'
import { Link, NavLink, Outlet, useLocation } from 'react-router'

const THEME_STORAGE_KEY = "springs-toolbox:theme:v1"

type Theme = 'light' | 'dark'

const PAGE_TITLES: Record<string, string> = {
  '/': '春之泉的在线工具箱',
  '/tools/base64': 'Base64 编码 / 解码',
  '/tools/encoding': '编码转换',
  '/tools/mojibake': '乱码修复',
  '/tools/cpp-ide': 'C/C++在线编译器 & IDE',
  '/tools/html-playground': 'HTML 在线编辑预览',
  '/tools/bootstrap-reference': 'Bootstrap 5 组件速查',
}

const TOOL_GROUPS = [
  {
    title: '文本工具',
    tools: [
      {
        to: '/tools/base64',
        label: 'Base64 编码 / 解码',
        icon: 'bi-code-square',
      },
      {
        to: '/tools/encoding',
        label: '编码转换',
        icon: 'bi-arrow-left-right',
      },
      {
        to: '/tools/mojibake',
        label: '乱码修复',
        icon: 'bi-wrench-adjustable-circle',
      },
    ],
  },
  {
    title: '编程工具',
    tools: [
      {
        to: '/tools/cpp-ide',
        label: 'C/C++在线编译器 & IDE',
        icon: 'bi-code-slash',
      },
    ],
  },
  {
    title: 'Web 工具',
    tools: [
      {
        to: '/tools/html-playground',
        label: 'HTML 在线编辑预览',
        icon: 'bi-window',
      },
      {
        to: '/tools/bootstrap-reference',
        label: 'Bootstrap 5 组件速查',
        icon: 'bi-bootstrap',
      },
    ],
  },
] as const

function toolLinkClass({ isActive }: { isActive: boolean }) {
  return `nav-link d-flex align-items-center gap-2 rounded ${
    isActive ? 'active' : 'link-body-emphasis'
  }`
}

function getInitialTheme(): Theme {
  return document.documentElement.getAttribute('data-bs-theme') === 'dark'
    ? 'dark'
    : 'light'
}

function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)

  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme)

    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // The theme still works when browser storage is unavailable.
    }
  }, [theme])

  const nextTheme = theme === 'dark' ? '浅色' : '深色'

  return (
    <Button
      type="button"
      variant="link"
      className="p-1 text-body-secondary"
      aria-label={`切换为${nextTheme}主题`}
      aria-pressed={theme === 'dark'}
      onClick={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
    >
      {theme === 'dark' ? (
        <i className="bi bi-sun-fill" aria-hidden="true" />
      ) : (
        <i className="bi bi-moon-stars-fill" aria-hidden="true" />
      )}
    </Button>
  )
}

function NavigationControls({
  onSearch,
  onToggleSidebar,
  toggleLabel,
  toggleExpanded,
}: {
  onSearch: () => void
  onToggleSidebar: () => void
  toggleLabel: string
  toggleExpanded: boolean
}) {
  return (
    <div className="d-flex align-items-center gap-1">
      <ThemeToggle />
      <Button
        type="button"
        variant="link"
        size="sm"
        className="p-1 text-body-secondary"
        aria-label="搜索工具"
        title="搜索工具"
        onClick={onSearch}
      >
        <i className="bi bi-search" aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="link"
        size="sm"
        className="p-1 text-body-secondary"
        aria-label={toggleLabel}
        title={toggleLabel}
        aria-expanded={toggleExpanded}
        aria-controls="mobile-tool-navigation"
        onClick={onToggleSidebar}
      >
        <i className="bi bi-layout-sidebar-inset" aria-hidden="true" />
      </Button>
    </div>
  )
}

function SidebarNavigation({
  onNavigate,
  query = '',
}: {
  onNavigate?: () => void
  query?: string
}) {
  const normalizedQuery = query.trim().toLocaleLowerCase('zh-CN')
  const groups = TOOL_GROUPS.map((group) => ({
    ...group,
    tools: group.tools.filter(
      (tool) =>
        !normalizedQuery ||
        tool.label.toLocaleLowerCase('zh-CN').includes(normalizedQuery) ||
        group.title.toLocaleLowerCase('zh-CN').includes(normalizedQuery),
    ),
  })).filter((group) => group.tools.length > 0)

  return (
    <Nav className="flex-column gap-1" aria-label="工具列表">
      {groups.map((group) => (
        <Nav.Item key={group.title}>
          <span className="d-block px-2 pt-2 pb-1 small text-body-secondary">
            {group.title}
          </span>
          {group.tools.map((tool) => (
            <NavLink
              key={tool.to}
              to={tool.to}
              end
              className={toolLinkClass}
              onClick={onNavigate}
            >
              <i className={`bi ${tool.icon}`} aria-hidden="true" />
              <span>{tool.label}</span>
            </NavLink>
          ))}
        </Nav.Item>
      ))}
      {groups.length === 0 ? (
        <Nav.Item className="px-2 py-3 small text-body-secondary">
          没有找到匹配的工具
        </Nav.Item>
      ) : null}
    </Nav>
  )
}

function SiteLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [sidebarVisible, setSidebarVisible] = useState(true)
  const { pathname } = useLocation()
  const currentTitle = PAGE_TITLES[pathname] ?? '页面不存在'

  function openMobileSearch() {
    setSearchQuery('')
    setSearchOpen(true)
    setMobileNavOpen(true)
  }

  function toggleSidebar() {
    setSidebarVisible((current) => !current)
    setSearchOpen(false)
    setSearchQuery('')
  }

  function openDesktopSearch() {
    setSidebarVisible(true)

    if (searchOpen) {
      setSearchOpen(false)
      setSearchQuery('')
    } else {
      setSearchOpen(true)
    }
  }

  function closeMobileNavigation() {
    setMobileNavOpen(false)
    setSearchOpen(false)
    setSearchQuery('')
  }

  return (
    <div className="d-lg-flex min-vh-100 bg-body">
      <div className="d-none d-lg-block flex-shrink-0">
        <Collapse in={sidebarVisible} dimension="width">
          <div style={{ width: '280px' }}>
            <aside
              aria-label="工具分类"
              className="position-sticky top-0 vh-100 d-flex flex-column overflow-hidden"
              style={{ width: '280px' }}
            >
              <div className="p-3">
                <Link
                  to="/"
                  className="d-flex align-items-center gap-2 text-decoration-none link-body-emphasis fw-semibold fs-5"
                >
                  <i
                    className="bi bi-tools fs-4 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    <span
                      style={{
                        fontFamily: 'KaiTi, STKaiti, "Kaiti SC", serif',
                      }}
                    >
                      春之泉
                    </span>
                    的在线工具箱
                  </span>
                </Link>
              </div>

              <div className="px-2 pt-2">
                <NavigationControls
                  onSearch={openDesktopSearch}
                  onToggleSidebar={toggleSidebar}
                  toggleLabel="隐藏侧边栏"
                  toggleExpanded={sidebarVisible}
                />
              </div>

              <Collapse in={searchOpen}>
                <div className="px-2 pt-2">
                  <Form.Control
                    type="search"
                    size="sm"
                    aria-label="搜索工具"
                    placeholder="搜索工具"
                    value={searchQuery}
                    autoFocus
                    onChange={(event) =>
                      setSearchQuery(event.currentTarget.value)
                    }
                  />
                </div>
              </Collapse>

              <div className="p-2 pb-1">
                <Link
                  to="/"
                  className="btn btn-primary w-100 rounded-pill d-flex align-items-center justify-content-center gap-2"
                >
                  <i className="bi bi-grid" aria-hidden="true" />
                  全部工具
                </Link>
              </div>

              <div className="flex-grow-1 overflow-y-auto p-2">
                <SidebarNavigation query={searchQuery} />
              </div>
            </aside>
          </div>
        </Collapse>
      </div>

      <div className="d-flex min-w-0 flex-grow-1 flex-column">
        <Navbar
          bg="body"
          className={`${sidebarVisible ? 'd-lg-none ' : ''}sticky-top`}
          aria-label="主导航"
        >
          <Container fluid="xl" className="py-1">
            <div className="d-flex align-items-center gap-2 min-w-0">
              {!sidebarVisible ? (
                <div className="d-none d-lg-flex">
                  <NavigationControls
                    onSearch={openDesktopSearch}
                    onToggleSidebar={toggleSidebar}
                    toggleLabel="显示侧边栏"
                    toggleExpanded={false}
                  />
                </div>
              ) : null}
              <div className="d-lg-none">
                <NavigationControls
                  onSearch={openMobileSearch}
                  onToggleSidebar={() => {
                    setSearchOpen(false)
                    setSearchQuery('')
                    setMobileNavOpen(true)
                  }}
                  toggleLabel="打开工具菜单"
                  toggleExpanded={mobileNavOpen}
                />
              </div>
              <span className="d-none d-lg-inline fw-semibold text-truncate">
                {sidebarVisible ? (
                  currentTitle
                ) : (
                  <>
                    <span
                      style={{
                        fontFamily: 'KaiTi, STKaiti, "Kaiti SC", serif',
                      }}
                    >
                      春之泉
                    </span>
                    的在线工具箱
                  </>
                )}
              </span>
              <span className="d-lg-none fw-semibold text-truncate">
                <span
                  style={{
                    fontFamily: 'KaiTi, STKaiti, "Kaiti SC", serif',
                  }}
                >
                  春之泉
                </span>
                的在线工具箱
              </span>
            </div>
          </Container>
        </Navbar>

        <Offcanvas
          id="mobile-tool-navigation"
          show={mobileNavOpen}
          onHide={() => setMobileNavOpen(false)}
          placement="start"
          className="d-lg-none"
        >
          <Offcanvas.Header closeButton className="pb-0" />
          <Offcanvas.Body className="p-2">
            {searchOpen ? (
              <div className="px-2 pb-2">
                <Form.Control
                  type="search"
                  size="sm"
                  aria-label="搜索工具"
                  placeholder="搜索工具"
                  value={searchQuery}
                  autoFocus
                  onChange={(event) =>
                    setSearchQuery(event.currentTarget.value)
                  }
                />
              </div>
            ) : null}
            <SidebarNavigation
              query={searchQuery}
              onNavigate={closeMobileNavigation}
            />
          </Offcanvas.Body>
        </Offcanvas>

        <Container fluid="xl" className="py-4 flex-grow-1">
          <main id="main-content">
            <Outlet />
          </main>
        </Container>

        <footer className="py-3 mt-auto">
          <Container fluid="xl">
            <p className="small text-body-secondary mb-0">
              所有工具均在浏览器本地处理，不会上传输入内容。
            </p>
          </Container>
        </footer>
      </div>
    </div>
  )
}

export default SiteLayout
