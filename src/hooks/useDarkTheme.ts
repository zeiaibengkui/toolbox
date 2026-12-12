import { useEffect, useState } from 'react'

export function useDarkTheme() {
  const [isDark, setIsDark] = useState(
    () => document.documentElement.getAttribute('data-bs-theme') === 'dark',
  )

  useEffect(() => {
    const updateTheme = () => {
      setIsDark(
        document.documentElement.getAttribute('data-bs-theme') === 'dark',
      )
    }
    const observer = new MutationObserver(updateTheme)

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-bs-theme'],
    })

    return () => observer.disconnect()
  }, [])

  return isDark
}
