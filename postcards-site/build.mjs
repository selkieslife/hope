// Build: node build.mjs  ->  dist/  (static, prerendered, no dependencies)
import fs from 'node:fs'
import path from 'node:path'
const root = path.dirname(new URL(import.meta.url).pathname)
const src = p => path.join(root, 'src', p)
const dist = path.join(root, 'dist')
const read = p => JSON.parse(fs.readFileSync(src(p), 'utf8'))

const cat = read('catalogue.json')
const placements = read('placements.json')
const items = cat.items.map(([s, n, d, p, c, v, g]) => ({ s, n, d, p, c, v, g: g ? 1 : 0 }))

// ---- validate ----
const slugs = new Set(items.map(i => i.s))
if (slugs.size !== items.length) throw new Error('Duplicate slug in catalogue')
const refs = [...placements.hero.map(h => h.slug), ...Object.values(placements.countries).flat(), ...placements.coffeeFeature]
for (const r of refs) if (!slugs.has(r)) throw new Error('Placement references unknown product: ' + r)
for (const i of items) if (!['veg', 'egg', 'non-veg'].includes(i.v)) throw new Error('Bad diet: ' + i.s)
for (const i of items) if (/(₹|rs\.?\s?\d|\binr\b|\d{3}\s?\/\s?\d{3})/i.test([i.n, i.d].join(' '))) throw new Error('Price-like text in ' + i.s)

const site = {
  maps: 'https://www.google.com/maps/dir/?api=1&destination=Selkie%27s+Cafe+The+Walk+Hiranandani+Estate+Thane',
  instagram: 'https://www.instagram.com/selkies.in/',
  instagramDm: 'https://ig.me/m/selkies.in',
  zomato: 'https://www.zomato.com/mumbai/selkies-hiranandani-estate-thane-west-thane/order',
  whatsapp: '917208073680',
  whatsappDisplay: '+91 72080 73680'
}

fs.rmSync(dist, { recursive: true, force: true })
fs.mkdirSync(path.join(dist, 'assets'), { recursive: true })
fs.cpSync(path.join(root, 'assets', 'img'), path.join(dist, 'assets', 'img'), { recursive: true })
fs.copyFileSync(src('style.css'), path.join(dist, 'assets', 'style.css'))
fs.copyFileSync(src('app.js'), path.join(dist, 'assets', 'app.js'))
fs.writeFileSync(path.join(dist, 'assets', 'data.js'), 'export default ' + JSON.stringify({ items, placements, site }) + '\n')

const app = await import(path.join(dist, 'assets', 'app.js'))
const tpl = fs.readFileSync(src('template.html'), 'utf8')
const jsonld = JSON.stringify({
  '@context': 'https://schema.org', '@type': 'CafeOrCoffeeShop', name: 'Selkie’s Café & Bakery',
  address: { '@type': 'PostalAddress', streetAddress: '1st floor, The Walk, Hiranandani Estate', addressLocality: 'Thane West', addressRegion: 'Maharashtra', addressCountry: 'IN' },
  sameAs: [site.instagram], hasMap: site.maps
})
let pages = 0
for (const [route, meta] of Object.entries(app.ROUTES)) {
  const html = tpl
    .replaceAll('{{title}}', meta.title).replaceAll('{{desc}}', meta.desc)
    .replace('{{jsonld}}', jsonld).replace('{{instagram}}', site.instagram)
    .replace('{{main}}', () => app.renderRoute(route, {}, new Set()))
  const dir = route === '/' ? dist : path.join(dist, route)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'index.html'), html)
  pages++
}
fs.writeFileSync(path.join(dist, '404.html'), fs.readFileSync(path.join(dist, 'index.html'), 'utf8'))
console.log(`built ${pages} pages, ${items.length} products, ${app.catalogueStats().countries.length} countries, ${app.catalogueStats().heroes} hero cards`)
