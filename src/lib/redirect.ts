/** Hanya path internal; tolak URL lain, "//host", dan "/\host" agar tidak jadi open redirect. */
export function safeRedirect(value: string | null, fallback: string) {
  return value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') ? value : fallback;
}
