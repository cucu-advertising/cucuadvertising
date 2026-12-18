import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import { SEO, SITE } from './src/constants/seo.js'
import { blogs } from './src/constants/blogs.js'

// Reads a data module from src/constants without running the app: image
// imports become plain strings, and the named exports are returned.
const loadData = (file, names) => {
  let src = fs.readFileSync(file, 'utf8')
  src = src.replace(/^import\s+(\w+)\s+from\s+["'][^"']+["'];?$/gm, 'const $1 = "";')
  src = src.replace(/^export\s+(const|function)\s/gm, '$1 ')
  return new Function(`${src}\nreturn { ${names.join(', ')} };`)()
}

const slugify = (title) => (title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

// Search engine files.
//  - index.html gets the homepage's title, description and keywords from
//    src/constants/seo.js, so crawlers see them before any script runs.
//  - robots.txt and sitemap.xml are written into every build, listing the main
//    pages, every project page, every open job and every blog post.
const seoFiles = () => ({
  name: 'cucu-seo-files',
  transformIndexHtml(html) {
    const h = SEO.home
    return html
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(h.title)}</title>`)
      .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${escapeHtml(h.description)}" />\n    <meta name="keywords" content="${escapeHtml(h.keywords)}" />`)
  },
  generateBundle() {
    const { allProjects } = loadData('src/constants/projects.js', ['allProjects'])
    const { jobs } = loadData('src/constants/jobs.js', ['jobs'])
    const paths = [
      ['/', '1.0'], ['/portfolio', '0.9'], ['/services', '0.8'], ['/about', '0.8'], ['/contact', '0.8'], ['/careers', '0.6'],
      ['/showcase', '0.6'], ['/clients', '0.6'], ['/careers/apply', '0.4'],
      ...allProjects.filter((p) => !p.disableDetail).map((p) => [`/project/${p.slug || slugify(p.title)}`, '0.7']),
      // Only published roles: closed ones are never announced to search engines.
      ...jobs.filter((j) => j.open).map((j) => [`/careers/${j.slug}`, '0.5']),
      ['/blogs', '0.7'],
      ...blogs.map((b) => [`/blogs/${b.slug}`, '0.6', b.updated || b.date]),
    ]
    const today = new Date().toISOString().slice(0, 10)
    const urls = paths.map(([p, pr, mod]) => `  <url><loc>${SITE}${p}</loc><lastmod>${mod || today}</lastmod><priority>${pr}</priority></url>`).join('\n')
    this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` })
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nDisallow:\nDisallow: /cgi-bin/\nDisallow: /api/\nSitemap: ${SITE}/sitemap.xml\n` })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), seoFiles()],
  // Built files go in /static (not Vite's default /assets). On the live server an
  // upload then never has to replace the previous build's folder, and no cached
  // copy of an older file can be served in place of a new one.
  build: { assetsDir: 'static' },
})
