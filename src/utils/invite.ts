// The fragment of a call link is the room ID.
export function roomId(hash: string) {
  return /^#[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(hash) ? hash.slice(1) : null
}

export function roomIdFromLink(link: string, page: Pick<URL, 'origin' | 'pathname'>) {
  const url = new URL(link)
  return url.origin === page.origin && url.pathname === page.pathname ? roomId(url.hash) : null
}
