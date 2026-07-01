export function isSameOrigin(candidateUrl: string, baseUrl: string): boolean {
  return new URL(candidateUrl, baseUrl).origin === new URL(baseUrl).origin;
}

export function isHttpUrl(url: URL): boolean {
  return url.protocol === 'http:' || url.protocol === 'https:';
}
