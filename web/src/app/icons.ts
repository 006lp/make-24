const paths: Record<string, string> = {
  classic: '<path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/>',
  daily: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  reverse: '<path d="m9 14-4-4 4-4"/><path d="M5 10h9a5 5 0 0 1 5 5v3"/>',
  survival: '<circle cx="12" cy="13" r="8"/><path d="M12 9v5l3 2M9 2h6"/>',
  solver: '<path d="M4 5h16M4 12h16M4 19h16"/><path d="M8 2v6M16 9v6M10 16v6"/>',
  backspace: '<path d="m10 8 4 4-4 4M14 8l-4 8"/><path d="M21 5H9l-6 7 6 7h12z"/>',
}

export function icon(name: keyof typeof paths): string {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
}
