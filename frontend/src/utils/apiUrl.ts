export function pageUrl(path: string, page: number, pageSize: number): string {
  const [basePath, queryString = ''] = path.split('?');
  const params = new URLSearchParams(queryString);
  params.set('page', String(page));
  params.set('limit', String(pageSize));
  return `${basePath}?${params.toString()}`;
}
