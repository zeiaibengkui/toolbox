# 春之泉的在线工具箱

一个使用 React、TypeScript、Vite 和 Bootstrap 5 构建的中文在线工具箱。

## 工具

- Base64 编码与解码，支持文件和 Data URL
- 字符编码转换，支持 UTF-8、GBK、Big5、Shift_JIS、EUC-KR 等
- Mojibake 乱码修复与部分恢复
- C/C++ 在线编译器与 OI 风格多测试点自动评测
- HTML/CSS/JavaScript 在线编辑和 iframe 预览
- Bootstrap 5 组件速查

## 技术栈

- React 19
- React Router 8
- React-Bootstrap 2
- CodeMirror 6
- Clang 22 WebAssembly
- Vite 8

## 本地开发

```bash
pnpm install
pnpm dev
```

访问 `http://localhost:5173`。

## 检查

```bash
pnpm lint
pnpm test
pnpm build
```

## 部署说明

站点使用 `BrowserRouter`。部署到静态托管平台时，需要将未知路径回退到 `index.html`。

C/C++ 在线编译器使用 `public/clang` 中约 28 MB 的本地 WASM 工具链。部署时必须同时发布该目录。

## GitHub Pages

推送到 `main` 后，GitHub Actions 会执行检查、构建并部署到：

https://zeiaibengkui.github.io/toolbox/
