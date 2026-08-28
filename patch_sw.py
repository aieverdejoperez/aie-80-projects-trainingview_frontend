import re

with open('apps/web/app/sw.js/route.ts', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace("export const dynamic = 'force-static';", "export const dynamic = 'force-dynamic';")

content = content.replace('export async function GET() {', '''export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const isOffline = searchParams.get('offline') === 'true';''')

content = content.replace('''\t\t\t\t\tif (cache !== CACHE_NAME && cache.startsWith("tv-pwa-cache-")) {
\t\t\t\t\t\treturn caches.delete(cache);
\t\t\t\t\t}''', '''\t\t\t\t\tif (! || (cache !== CACHE_NAME && cache.startsWith("tv-pwa-cache-"))) {
\t\t\t\t\t\treturn caches.delete(cache);
\t\t\t\t\t}''')

content = content.replace('''self.addEventListener("fetch", (event) => {
\tconst requestUrl = new URL(event.request.url);''', '''self.addEventListener("fetch", (event) => {
\tif (!) return;
\tconst requestUrl = new URL(event.request.url);''')

with open('apps/web/app/sw.js/route.ts', 'w', encoding='utf-8') as f:
    f.write(content)
print('Patched sw.js route')
