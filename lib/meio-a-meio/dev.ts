// AD-018: páginas internas de teste (/dev/*) só existem fora de produção.
// Em produção (`NODE_ENV=production`, o que inclui `next build`/`next start`)
// e em qualquer ambiente da Vercel (`VERCEL` definido) elas dão not-found.
export function paginasDevLiberadas(env: Record<string, string | undefined> = process.env): boolean {
  return env.NODE_ENV !== 'production' && !env.VERCEL;
}
