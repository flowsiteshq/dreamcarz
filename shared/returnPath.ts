export function accountReturnPath(value: unknown): string {
  if(typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f]/.test(value)) return "/dashboard";
  try {
    const url = new URL(value,"https://dreamcarz.io");
    if(url.origin === "https://dreamcarz.io"&&!url.pathname.startsWith("//")&&!/^\/(?:api|login)(?:\/|$)/i.test(url.pathname)) return url.pathname+url.search+url.hash;
  } catch {}
  return "/dashboard";
}
