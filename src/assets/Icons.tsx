import type { SVGAttributes } from 'preact'

type IconProps = SVGAttributes<SVGSVGElement> & { label?: string; off?: boolean }

// An icon is decorative unless it has a label. `off` draws a line through it.
function Icon({ label, off, children, ...props }: IconProps) {
  const role = label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true }
  return (
    <svg viewBox="0 0 24 24" {...role} {...props}>
      {children}
      {off && <path d="M2 2l20 20" />}
    </svg>
  )
}

export const ArrowIcon = (props: IconProps) => <Icon {...props}><path d="M4 12h16m-7-7 7 7-7 7" /></Icon>

export const CameraIcon = (props: IconProps) => (
  <Icon {...props}>
    <rect x="2" y="5" width="13.5" height="14" rx="3.5" />
    <path d="M15.5 10 21 6.8Q22 6.3 22 7.6v8.8q0 1.3-1 .8l-5.5-3.1" />
  </Icon>
)

export const CheckIcon = (props: IconProps) => <Icon {...props}><path stroke-width="2.6" d="m4 12 5 5L20 6" /></Icon>

export const FlipIcon = (props: IconProps) => (
  <Icon {...props}><path d="M3 11a9 9 0 0 1 15-5l3 3m0-6v6h-6M21 13a9 9 0 0 1-15 5l-3-3m0 6v-6h6" /></Icon>
)

export const HelpIcon = (props: IconProps) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M9.3 9a2.8 2.8 0 1 1 4.1 2.5q-1.4.7-1.4 2M12 17v.1" />
  </Icon>
)

export const LeaveIcon = (props: IconProps) => (
  <Icon {...props}>
    <path fill="currentColor" d="M2 11Q12 4 22 11Q23 12 22 15l-1 1-5-2v-3q-4-1-8 0v3l-5 2-1-1q-1-3 0-4Z" />
  </Icon>
)

export const LinkIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L11.8 5m2.2 6a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.5" />
  </Icon>
)

export const LockIcon = (props: IconProps) => (
  <Icon {...props}>
    <rect x="5" y="10" width="14" height="11" rx="2.5" />
    <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v1" />
  </Icon>
)

export const MicrophoneIcon = (props: IconProps) => (
  <Icon {...props}>
    <rect x="9" y="2" width="6" height="13" rx="3" />
    <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3" />
  </Icon>
)

export const MoreIcon = (props: IconProps) => <Icon {...props}><path stroke-width="3.5" d="M5 12h.1m6.9 0h.1m6.9 0h.1" /></Icon>

export const ThemeIcon = (props: IconProps) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="9.5" />
    <path fill="currentColor" stroke="none" d="M12 2.5a9.5 9.5 0 0 1 0 19Z" />
  </Icon>
)
