export function getFrontendOriginPolicy(): Array<string | RegExp> {
  const origins = (process.env.FRONTEND_URL || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (process.env.NODE_ENV !== 'production') {
    return [...origins, /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/];
  }
  return origins;
}
