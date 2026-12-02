// Selkie's Postcards to Thane: shared renderer (runs in Node at build time and in the browser).
import DATA from './data.js'
const { items, placements, site } = DATA
const bySlug = Object.fromEntries(items.map(i => [i.s, i]))
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const placeKey = p => (p === 'Thane' ? 'India' : p)
const CATS = ['Desserts', 'Bread', 'Savouries', 'Drinks', 'Coffee', 'Gelato']
const DIETS = ['egg', 'non-veg', 'veg']

// ---------- derived data ----------
const heroes = placements.hero.map(h => ({ ...h, item: bySlug[h.slug], place: bySlug[h.slug].p }))
const heroIndex = Object.fromEntries(heroes.map((h, i) => [h.slug, i]))
const present = [...new Set(items.map(i => placeKey(i.p)).filter(Boolean))]
const countries = [
  ...placements.countryOrder.filter(c => present.includes(c)),
  ...present.filter(c => !placements.countryOrder.includes(c)).sort((a, b) => a.localeCompare(b))
]
function featured(country) {
  const set = placements.countries[country]
  if (set) return set.map(s => bySlug[s])
  return items.filter(i => placeKey(i.p) === country).sort((a, b) => b.g - a.g).slice(0, 3)
}
const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight']

// ---------- small pieces ----------
const link = (href, inner, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${href}">${inner}</a>`
const btn = (href, t) => link(href, t, 'pill blue')
const wrap = t => `<section class="wrap">${t}</section>`
const menuHref = (o = {}) => {
  const q = new URLSearchParams()
  for (const k of ['q', 'cat', 'place', 'diet']) if (o[k]) q.set(k, o[k])
  const s = q.toString()
  return '/menu/' + (s ? '?' + s : '')
}
function heart(slug, saved) {
  const on = saved.has(slug)
  return `<button type="button" class="circle" data-heart="${slug}" aria-label="Save ${esc(bySlug[slug].n)}" aria-pressed="${on}">${on ? '♥' : '♡'}</button>`
}
function row(it, saved) {
  const hi = heroIndex[it.s]
  const meta = [it.p, it.c, it.v].filter(Boolean).join(' · ')
  return `<article class="item"><small>${esc(meta)}</small><div class="row"><h3>${esc(it.n)}</h3><span>${heart(it.s, saved)}</span></div>${it.d ? `<p>${esc(it.d)}</p>` : ''}${hi != null ? link('/?card=' + (hi + 1), 'Read postcard ↗', 'under') : ''}</article>`
}
const stamp = () => '<img class="postmark" src="/assets/img/logo.webp" alt="">'

// ---------- hero deck ----------
function deckInner(i, saved) {
  const n = heroes.length
  const h = heroes[i]
  const ph = h.place
  return `<div class="sheet" style="background-image:url(/assets/img/${heroes[(i + 2) % n].img}.webp)"></div><div class="sheet" style="background-image:url(/assets/img/${heroes[(i + 1) % n].img}.webp)"></div>
<div class="card" id="card"><button type="button" class="face front" id="front" data-turn><img class="art" draggable="false" src="/assets/img/${h.img}.webp" alt="${esc(h.title)}"><span class="stamp">Selkie’s<b>${esc(ph)}</b>✦ 0${i + 1} ✦</span><span class="caption"><span class="serif">${esc(h.title)}</span><small>Story ↶</small></span></button>
<div class="face back" id="back" inert><small>From ${esc(ph)} · To Thane</small><h3>${esc(h.title)}</h3><p>${esc(h.story)}</p>${link(menuHref({ q: h.pair }), 'Try with <u>' + esc(h.pair) + '</u>')}<div class="row">${link(menuHref({ place: placeKey(ph) }), 'Explore ' + esc(placeKey(ph)) + ' →', 'under')}${heart(h.slug, saved)}</div></div></div>`
}
const deckNumber = i => `0${i + 1} / 0${heroes.length}`

// ---------- country postcards ----------
function postcard(it, country, saved) {
  const hi = heroIndex[it.s]
  const img = hi != null ? heroes[hi].img : null
  const label = hi != null ? heroes[hi].title : it.n
  const story = hi != null ? heroes[hi].story : it.d
  const where = it.p === 'Thane' ? 'Thane' : country
  return `<article class="postal"><button type="button" class="mail ${img ? 'illustrated' : ''}" aria-expanded="false" data-flip>${img ? `<img class="scene" loading="lazy" src="/assets/img/${img}.webp" alt="">` : stamp()}<small>${esc(where)} · ${esc(it.c)}</small><span class="serif">${esc(label)}</span><span>Turn over ↶</span></button>
<div class="reply" hidden><small>${esc(it.p || country)} · ${esc(it.c)}</small><h3>${esc(label)}</h3>${story ? `<p>${esc(story)}</p>` : '<p>Ask our team about this one when you visit.</p>'}<div class="row"><button type="button" data-flip>↶ Front</button>${heart(it.s, saved)}</div></div></article>`
}
function panel(country, saved) {
  return `<div class="postgrid">${featured(country).map(it => postcard(it, country, saved)).join('')}</div>${link(menuHref({ place: country }), 'See ' + esc(country) + ' on the menu ↗', 'under')}`
}
function world(country, saved) {
  country = country || countries[0]
  return wrap(`<div class="atlas"><small>The postcard collection</small><h2>Where to <i>next?</i></h2>
<div class="routes"><div class="places" role="group" aria-label="Choose a country">${countries.map(c => `<button type="button" data-country="${esc(c)}" aria-pressed="${c === country}">${esc(c)}</button>`).join('')}</div>
<label>All countries ⌄<select id="places" aria-label="All countries">${countries.map(c => `<option${c === country ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label></div>
<div id="selection" aria-live="polite">${panel(country, saved)}</div></div>`)
}

// ---------- menu ----------
function filterItems(f = {}) {
  const q = norm((f.q || '').trim())
  return items.filter(it =>
    (!f.cat || it.c === f.cat) &&
    (!f.place || placeKey(it.p) === placeKey(f.place)) &&
    (!f.diet || it.v === f.diet) &&
    (!q || norm([it.n, it.d, it.p, it.c].join(' ')).includes(q)))
}
const resultsHTML = (f, saved) => filterItems(f).map(it => row(it, saved)).join('') || '<p>No matches. Try clearing the filters.</p>'
function menuPage(f, saved) {
  const sel = (id, label, opts, val) => `<select id="${id}" aria-label="${label}"><option value="">All ${label.toLowerCase()}s</option>${opts.map(o => `<option${o === val ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`
  const places = [...present].sort((a, b) => a.localeCompare(b))
  return wrap(`<small>Selkie’s menu</small><h2>What are you <i>craving?</i></h2>
${link(menuHref({ cat: 'Coffee' }), 'Coffee bar ↗', 'under')} &nbsp; ${link('/postcards/', 'Explore postcards ↗', 'under')}
<form class="filters" id="filters" role="search" onsubmit="return false"><input type="search" id="q" aria-label="Search menu" placeholder="Search the menu" value="${esc(f.q || '')}">${sel('f-cat', 'Category', CATS, f.cat)}${sel('f-place', 'Place', places, f.place)}${sel('f-diet', 'Diet', DIETS, f.diet)}<button type="button" id="clear">Clear filters</button></form>
<p>Places reflect culinary inspiration. Ask our team about allergens and today’s selection. Gelato flavours change often, so ask what is in the display today.</p>
<div class="list" id="results" aria-live="polite">${resultsHTML(f, saved)}</div>`)
}

// ---------- other pages ----------
const visit = () => wrap(`<div class="split"><div><small>The Walk · Thane West</small><h2>Meet us <i>upstairs.</i></h2><p>Head to the first floor of The Walk, Hiranandani Estate. Look for our blue sign beside Doolally and Pop Tates.</p><p>Choose a table inside with Wi-Fi and plug points, or take your coffee out under the canopy.</p>${link(site.maps, 'Get directions ↗', 'pill blue')}<p>${link(site.instagramDm, 'Ask about today’s hours or bakes ↗', 'under')}</p>${link(site.zomato, 'Order on Zomato ↗', 'under')}</div><img src="/assets/img/door.webp" alt="First floor entrance with Selkie’s blue sign"></div>`)
function enquiry(cake) {
  const heading = cake ? 'Custom <i>Cakes</i>' : 'Gifting <i>& Catering</i>'
  const draft = cake
    ? 'Hi Selkie’s, I’d like to enquire about a custom cake.\nOccasion & date: \nServings: \nFlavour & egg preference: \nDesign idea: \nPickup or delivery area: '
    : 'Hi Selkie’s, I’d like to enquire about gifting or catering.\nCompany / event: \nDate: \nGift boxes or catering: \nQuantity / guest count: \nDietary needs: \nDelivery area: '
  const wa = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(draft)}`
  return wrap(`<div class="service"><div><small>Selkie’s Café & Bakery · Thane</small><h2>${heading}</h2>
<p>${cake ? 'From a birthday cake for two to a three-tier wedding cake, tell us what you’re celebrating. We’ll work with you on the flavour, finish and size.' : 'Send clients a box of cookies and tea cakes, or bring pastries and savoury sandos to an office breakfast. We pack individual gifts and bulk orders for teams, weddings and events.'}</p>
<a class="pill blue" target="_blank" rel="noopener" href="${wa}">Enquire on WhatsApp ↗</a>
<p class="fine">${esc(site.whatsappDisplay)} · Opens an editable message.<br>We’ll confirm availability and order details in chat.</p></div>
<aside>${stamp()}<small>To Selkie’s · Thane</small><h3>${cake ? 'Your cake brief' : 'Your event brief'}</h3>
<p>${cake ? 'Share the date, number of servings, flavour and egg preference. You can attach a sketch or reference photo in WhatsApp.' : 'Share your company or event name, date, box quantity or guest count, dietary needs and delivery area.'}</p>
${link(cake ? '/gifting-catering/' : '/custom-cakes/', (cake ? 'Gifting & Catering' : 'Custom Cakes') + ' ↗', 'under')}</aside></div>`)
}
const story = () => wrap(`<div class="split"><div><small>Our story</small><h2>Why <i>Selkie’s?</i></h2><p>In Celtic folklore, a selkie slips out of its sealskin to become human. We fell for the story through the animated film <em>Song of the Sea</em>. The seal in our name became a stamp on the things we make.</p><p>We started with five seats in Thane. Today, at The Walk, you can pull apart a Polish babka, share a Japanese sando and finish with a coffee dreamed up right here.</p>${btn('/postcards/', 'Explore the postcards →')}</div><img src="/assets/img/inside.webp" alt="Inside the café"></div>`)
const savedPage = saved => {
  const list = [...saved].map(s => bySlug[s]).filter(Boolean)
  return wrap(`<h2>My <i>picks</i></h2><div id="saved-body">${list.length ? `<div class="list">${list.map(it => row(it, saved)).join('')}</div>` : '<p>Tap ♡ on the menu to keep a list on this device for your visit.</p>'}</div>${btn('/menu/', 'Browse menu')} ${btn('/visit/', 'Visit us ↗')}`)
}
function home(saved, startIndex = 0) {
  const n = heroes.length
  const coffee = placements.coffeeFeature.map(s => bySlug[s])
  return `<section class="hero"><div class="grid"><div class="intro"><small>Selkie’s Café & Bakery · Thane</small><h1>The world,<br> <i>one bite</i><br> at a time.</h1><p>${WORDS[n]} postcards from our bakery and coffee bar.<br>Turn one over for the story behind it.</p>${link('/menu/', 'Explore the menu &nbsp; ↗', 'under desktop')}</div>
<div class="stage"><div class="deck" id="deck">${deckInner(startIndex, saved)}</div><div class="controls"><button type="button" class="circle" aria-label="Previous postcard" data-step="-1">←</button><small id="number" aria-live="polite">${deckNumber(startIndex)}</small><button type="button" class="under" id="turn" data-turn>↶ Turn over</button><button type="button" class="circle" aria-label="Next postcard" data-step="1">→</button></div></div></div></section>
<div class="strip">${link('/visit/', '1st floor · The Walk, Hiranandani Estate, Thane &nbsp; ↗')}</div>${world('Italy', saved)}
<div class="pink">${wrap(`<small>From our coffee bar</small><h2>Stay for <i>coffee.</i></h2><div class="list">${coffee.map(c => row(c, saved)).join('')}</div>${btn(menuHref({ cat: 'Coffee' }), 'All coffees →')}`)}</div>${visit()}`
}

// ---------- routes ----------
export const ROUTES = {
  '/': { title: 'Selkie’s Café & Bakery · The Walk, Thane', desc: 'Discover Japanese cream puffs, Hungarian chocolate cake and signature coffee at Selkie’s, first floor, The Walk, Hiranandani Estate, Thane.' },
  '/postcards/': { title: 'Postcards from around the world · Selkie’s, Thane', desc: 'Browse the countries behind our bakes and coffees, from Italy and Japan to Hungary, Poland and India.' },
  '/menu/': { title: 'Menu · Selkie’s Café & Bakery, Thane', desc: 'Search and filter Selkie’s bakes, breads, savouries, drinks, coffee and gelato by craving, place or diet.' },
  '/my-picks/': { title: 'My picks · Selkie’s, Thane', desc: 'Your saved Selkie’s favourites on this device.' },
  '/our-story/': { title: 'Our story · Selkie’s Café & Bakery, Thane', desc: 'Why Selkie’s: a Celtic selkie, five seats in Thane, and a first-floor café at The Walk.' },
  '/visit/': { title: 'Visit · Selkie’s, first floor, The Walk, Thane', desc: 'Directions, entrance and seating for Selkie’s on the first floor of The Walk, Hiranandani Estate, Thane West.' },
  '/custom-cakes/': { title: 'Custom cakes · Selkie’s, Thane', desc: 'Birthday to tiered wedding cakes. Start an enquiry on WhatsApp.' },
  '/gifting-catering/': { title: 'Gifting & catering · Selkie’s, Thane', desc: 'Client gifts, team breakfasts, wedding favours and event orders. Start an enquiry on WhatsApp.' }
}
export function renderRoute(path, query = {}, saved = new Set()) {
  switch (path) {
    case '/': return home(saved, Math.max(0, Math.min(heroes.length - 1, (+query.card || 1) - 1)))
    case '/postcards/': return world(null, saved)
    case '/menu/': return menuPage(query, saved)
    case '/my-picks/': return savedPage(saved)
    case '/our-story/': return story()
    case '/visit/': return visit() + wrap('<div class="split"><img src="/assets/img/inside.webp" alt="Inside the café"><img src="/assets/img/terrace.webp" alt="Outdoor seating at night"></div>')
    case '/custom-cakes/': return enquiry(true)
    case '/gifting-catering/': return enquiry(false)
    default: return null
  }
}
export const catalogueStats = () => ({ items: items.length, countries, heroes: heroes.length })

// ---------- browser behaviour ----------
if (typeof document !== 'undefined') {
  const $ = id => document.getElementById(id)
  let saved = new Set(), idx = 0, flipped = false, country = countries[0], tx, ty
  try { saved = new Set(JSON.parse(localStorage.getItem('selkies.picks') || '[]')) } catch { /* in-memory fallback */ }
  const persist = () => { try { localStorage.setItem('selkies.picks', JSON.stringify([...saved])) } catch { /* ignore */ } }
  const normPath = p => (p.endsWith('/') ? p : p + '/')
  const reduce = () => matchMedia('(prefers-reduced-motion:reduce)').matches

  function legacyHash() {
    const h = location.hash.slice(1)
    if (!h) return null
    const [p, a, v] = h.split('/')
    const map = { home: '/', world: '/postcards/', saved: '/my-picks/', story: '/our-story/', visit: '/visit/', cakes: '/custom-cakes/', gifting: '/gifting-catering/' }
    if (p === 'menu') {
      const k = { k: 'cat', c: 'place', q: 'q' }[a]
      return k && v ? menuHref({ [k]: decodeURIComponent(v) }) : '/menu/'
    }
    if (p === 'card') return '/?card=' + (+a + 1)
    return map[p] || null
  }
  function updateCount() { $('count').textContent = saved.size || '' }
  function show(scroll = true) {
    const url = new URL(location.href)
    const path = normPath(url.pathname)
    const query = Object.fromEntries(url.searchParams)
    const html = renderRoute(path, query, saved)
    const meta = ROUTES[path]
    if (html == null) return
    $('main').innerHTML = html
    document.title = meta.title
    document.querySelector('meta[name=description]').setAttribute('content', meta.desc)
    updateCount()
    if (path === '/') { idx = Math.max(0, Math.min(heroes.length - 1, (+query.card || 1) - 1)); flipped = false; if (query.card) turn() }
    country = countries[0]
    if (scroll) window.scrollTo(0, 0)
    if (scroll) { const h = $('main').querySelector('h1,h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }) } }
  }
  function go(href) { history.pushState({}, '', href); show() }

  function turn() {
    if (!$('card')) return
    flipped = !flipped
    $('card').classList.toggle('flip', flipped)
    $('front').inert = flipped; $('back').inert = !flipped
    $('turn').textContent = flipped ? '↶ See front' : '↶ Turn over'
  }
  function draw(d = 0) {
    const n = heroes.length
    idx = (idx + d + n) % n; flipped = false
    $('deck').innerHTML = deckInner(idx, saved)
    $('number').textContent = deckNumber(idx)
    $('turn').textContent = '↶ Turn over'
    if (d && !reduce()) $('card').animate([{ transform: `translateX(${d * 22}%) rotate(${d * 14}deg)`, opacity: .35 }, { transform: 'rotate(4deg)', opacity: 1 }], { duration: 450, easing: 'ease-out' })
  }
  function choose(c) {
    country = c
    document.querySelectorAll('.places button').forEach(b => {
      const on = b.dataset.country === c
      b.setAttribute('aria-pressed', on)
      if (on) b.parentElement.scrollLeft = b.offsetLeft - (b.parentElement.clientWidth - b.offsetWidth) / 2
    })
    $('places').value = c
    $('selection').innerHTML = panel(c, saved)
  }
  function refilter() {
    const f = { q: $('q').value, cat: $('f-cat').value, place: $('f-place').value, diet: $('f-diet').value }
    $('results').innerHTML = resultsHTML(f, saved)
    history.replaceState({}, '', menuHref(f))
  }
  function refreshHearts() {
    document.querySelectorAll('[data-heart]').forEach(b => { const on = saved.has(b.dataset.heart); b.setAttribute('aria-pressed', on); b.textContent = on ? '♥' : '♡' })
    updateCount()
    if (location.pathname.replace(/\/$/, '') === '/my-picks') show(false)
  }

  document.addEventListener('click', e => {
    const t = e.target.closest('a,button,[data-heart]')
    if (!t) return
    if (t.dataset.heart) { const s = t.dataset.heart; saved.has(s) ? saved.delete(s) : saved.add(s); persist(); refreshHearts(); return }
    if (t.dataset.flip != null) {
      const art = t.closest('article'); const [front, back] = art.children
      back.hidden = !back.hidden; front.hidden = !back.hidden
      front.setAttribute('aria-expanded', front.hidden)
      ;(back.hidden ? front : back.querySelector('button')).focus({ preventScroll: true })
      return
    }
    if (t.dataset.turn != null) return turn()
    if (t.dataset.step) return draw(+t.dataset.step)
    if (t.dataset.country) return choose(t.dataset.country)
    if (t.id === 'clear') { $('filters').reset(); $('q').value = ''; return refilter() }
    if (t.tagName === 'A' && t.origin === location.origin && !t.target && !e.metaKey && !e.ctrlKey && !e.shiftKey && ROUTES[normPath(t.pathname)]) { e.preventDefault(); go(t.pathname + t.search) }
  })
  document.addEventListener('input', e => { if (e.target.closest('#filters')) refilter() })
  document.addEventListener('change', e => { if (e.target.id === 'places') choose(e.target.value); else if (e.target.closest('#filters')) refilter() })
  document.addEventListener('keydown', e => {
    if ($('deck') && ['ArrowLeft', 'ArrowRight'].includes(e.key) && !e.target.closest('.atlas,#filters')) draw(e.key === 'ArrowLeft' ? -1 : 1)
  })
  document.addEventListener('touchstart', e => { if (e.target.closest('#deck')) { tx = e.touches[0].clientX; ty = e.touches[0].clientY } }, { passive: true })
  document.addEventListener('touchend', e => {
    if (!e.target.closest('#deck') || tx == null) return
    const dx = tx - e.changedTouches[0].clientX
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(ty - e.changedTouches[0].clientY)) draw(Math.sign(dx))
    tx = null
  })
  addEventListener('popstate', () => show())
  const lh = legacyHash()
  if (lh) history.replaceState({}, '', lh)
  show(false)
}
