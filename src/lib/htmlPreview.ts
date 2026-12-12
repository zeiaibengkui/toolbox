export type HtmlPreviewSources = {
  html: string
  css: string
  js: string
}

export const HTML_PREVIEW_MESSAGE_SOURCE = 'chunzhiquan-html-preview'

const CONSOLE_BRIDGE = `<script>
(() => {
  const source = ${JSON.stringify(HTML_PREVIEW_MESSAGE_SOURCE)};
  const send = (level, values) => {
    const message = values.map((value) => {
      if (typeof value === 'string') return value;
      try {
        return JSON.stringify(value);
      } catch {
        return String(value);
      }
    }).join(' ');
    parent.postMessage({ source, level, message }, '*');
  };

  for (const level of ['log', 'info', 'warn', 'error']) {
    const original = console[level].bind(console);
    console[level] = (...values) => {
      original(...values);
      send(level, values);
    };
  }

  window.addEventListener('error', (event) => {
    send('error', [event.message]);
  });
  window.addEventListener('unhandledrejection', (event) => {
    send('error', [String(event.reason)]);
  });
})();
</script>`

export function buildHtmlPreviewDocument({
  html,
  css,
  js,
}: HtmlPreviewSources): string {
  const safeCss = css.replace(/<\/style/gi, '<\\/style')
  const safeJs = js.replace(/<\/script/gi, '<\\/script')
  const isFullDocument = /^\s*(?:<!doctype\s+html|<html[\s>])/i.test(html)

  if (isFullDocument) {
    let document = html

    if (safeCss.trim()) {
      document = insertBeforeClosingTag(
        document,
        'head',
        `<style>${safeCss}</style>`,
      )
    }

    document = insertBeforeClosingTag(document, 'head', CONSOLE_BRIDGE)

    if (safeJs.trim()) {
      document = insertBeforeClosingTag(
        document,
        'body',
        `<script>${safeJs}</script>`,
      )
    }

    return document
  }

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>${safeCss}</style>
</head>
<body>
${html}
${CONSOLE_BRIDGE}
<script>${safeJs}</script>
</body>
</html>`
}

function insertBeforeClosingTag(
  document: string,
  tag: 'head' | 'body',
  content: string,
): string {
  const closingTag = `</${tag}>`
  const index = document.toLowerCase().lastIndexOf(closingTag)

  if (index === -1) {
    return `${content}\n${document}`
  }

  return `${document.slice(0, index)}${content}\n${document.slice(index)}`
}
