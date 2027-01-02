import type { RefObject } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { CheckIcon, LinkIcon } from '../assets/Icons.tsx'
import styles from '../assets/styles/CopyLink.module.css'
import shared from '../assets/styles/Shared.module.css'

type Props = {
  label: string
  primary?: boolean
  buttonRef?: RefObject<HTMLButtonElement | null>
  onFail: () => void
}

export function CopyLink({ label, primary, buttonRef, onFail }: Props) {
  const [copiedAt, setCopiedAt] = useState(0)

  useEffect(() => {
    if (!copiedAt) return
    const timer = setTimeout(() => setCopiedAt(0), 2000)
    return () => clearTimeout(timer)
  }, [copiedAt])

  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href)
      setCopiedAt(Date.now())
    } catch {
      onFail()
    }
  }

  return (
    <button
      class={primary ? `${shared.primary} ${styles.large}` : styles.small}
      data-copied={copiedAt ? '' : undefined}
      aria-live="polite"
      ref={buttonRef}
      onClick={copy}
    >
      {copiedAt ? <CheckIcon /> : <LinkIcon />}
      <span>{copiedAt ? 'Link copied!' : label}</span>
    </button>
  )
}
