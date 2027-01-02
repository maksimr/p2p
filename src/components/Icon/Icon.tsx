import type { SVGAttributes } from 'preact'
import { icons, type IconName } from './Icon.const.ts'

type Props = SVGAttributes<SVGSVGElement> & { name: IconName; label?: string; off?: boolean }

// An icon is decorative unless it has a label. `off` draws a line through it.
export function Icon({ name, label, off, ...props }: Props) {
  const role = label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true }
  // Drop the file's own <svg> tag, which only styles it for previews. Base.css styles this one.
  const shapes = icons[name].replace(/<\/?svg[^>]*>/g, '')
  return (
    <svg viewBox="0 0 24 24" {...role} {...props}>
      <g dangerouslySetInnerHTML={{ __html: shapes }} />
      {off && <path d="M2 2l20 20" />}
    </svg>
  )
}
