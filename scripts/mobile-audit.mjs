// Mobile audit: render every prerendered route at iPhone viewport and measure
// what actually breaks on a phone — not what looks suspicious in the source.
//
// Checks per route, at 390x844 (iPhone 12/13/14) and 360x800 (small Android):
//   1. PAGE-LEVEL HORIZONTAL SCROLL — the cardinal mobile sin. scrollWidth of the
//      document exceeding the viewport means the whole page wobbles sideways.
//   2. OVERFLOWING ELEMENTS — which specific elements poke past the right edge,
//      excluding descendants of an overflow-x container (those scroll by design).
//   3. TINY TAP TARGETS — interactive elements under 40px in either dimension.
//      Reported as counts; a handful in dense nav is normal, dozens is a problem.
//   4. TINY TEXT — visible text nodes rendering under 12px.
//
// Usage: node scripts/mobile-audit.mjs   (requires dist/ from a prior build)

import { createServer } from 'node:http'
import { readFile, mkdir } from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'
import { join, extname, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const DIST = join(ROOT, 'dist')

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml', '.gpx': 'application/gpx+xml',
}

const ROUTES = process.argv[2]
  ? [process.argv[2]]
  : [
      '/', '/today', '/events', '/incidents', '/eats', '/nightlife', '/jobs', '/deals',
      '/directory', '/cities', '/about', '/guides',
      '/community/local-love', '/community/voices', '/submit', '/advertise',
      '/guides/lake-geneva-public-access-guide',
      '/guides/things-to-do-lake-geneva',
      '/guides/yerkes-observatory',
      '/guides/lake-geneva-shore-path',
      '/guides/lake-geneva-faq',
      '/guides/cost-of-living-lake-geneva',
      '/guides/where-to-stay-lake-geneva',
      '/guides/moving-to-lake-geneva',
      '/guides/lake-geneva-schools',
      '/guides/lake-geneva-vs-williams-bay',
      '/guides/things-to-do-lake-geneva-in-winter',
      '/guides/best-things-to-do-lake-geneva-in-summer',
      '/guides/things-to-do-lake-geneva-with-kids',
      '/guides/streblow-boats-geneva-lake',
      '/guides/big-foot-beach-state-park',
      '/guides/lake-geneva-neighborhoods',
      '/lake-geneva-weather', '/lake-geneva-webcams', '/market-report',
      '/best-of/restaurants-lake-geneva',
    ]

const VIEWPORTS = [
  { name: 'iphone', width: 390, height: 844 },
  { name: 'small-android', width: 360, height: 800 },
]

function serveDist(shell) {
  return new Promise((res) => {
    const server = createServer(async (req, response) => {
      try {
        const urlPath = decodeURIComponent((req.url || '/').split('?')[0])
        const filePath = join(DIST, urlPath)
        if (extname(filePath) && existsSync(filePath)) {
          response.writeHead(200, { 'Content-Type': MIME[extname(filePath)] ?? 'application/octet-stream' })
          response.end(await readFile(filePath))
          return
        }
        response.writeHead(200, { 'Content-Type': MIME['.html'] })
        response.end(shell)
      } catch {
        response.writeHead(500); response.end('error')
      }
    })
    server.listen(0, () => res(server))
  })
}

const AUDIT_FN = `() => {
  const vw = window.innerWidth
  const doc = document.documentElement

  // Elements that poke past the right edge, excluding those inside a scroll container.
  const inScroller = (el) => {
    for (let n = el.parentElement; n; n = n.parentElement) {
      const o = getComputedStyle(n).overflowX
      if (o === 'auto' || o === 'scroll' || o === 'hidden') return true
    }
    return false
  }
  const offenders = []
  for (const el of document.body.querySelectorAll('*')) {
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) continue
    if (r.right > vw + 1 && !inScroller(el)) {
      offenders.push({
        tag: el.tagName.toLowerCase(),
        cls: (el.className && typeof el.className === 'string') ? el.className.slice(0, 90) : '',
        right: Math.round(r.right), width: Math.round(r.width),
        text: (el.textContent || '').trim().slice(0, 40),
      })
      if (offenders.length >= 8) break
    }
  }

  // Tap targets under 40px in both dimensions.
  let tinyTargets = 0
  const tinyExamples = []
  for (const el of document.querySelectorAll('a, button, [role="button"], input, select')) {
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) continue
    if (r.height < 40 && r.width < 40) {
      tinyTargets++
      if (tinyExamples.length < 4)
        tinyExamples.push(\`\${el.tagName.toLowerCase()} "\${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24)}" \${Math.round(r.width)}x\${Math.round(r.height)}\`)
    }
  }

  // Visible text under 12px.
  let tinyText = 0
  const tinyTextExamples = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const seen = new Set()
  while (walker.nextNode()) {
    const t = walker.currentNode
    if (!t.textContent.trim()) continue
    const el = t.parentElement
    if (!el || seen.has(el)) continue
    seen.add(el)
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) continue
    const fs = parseFloat(getComputedStyle(el).fontSize)
    if (fs < 12) {
      tinyText++
      if (tinyTextExamples.length < 4)
        tinyTextExamples.push(\`\${fs}px "\${t.textContent.trim().slice(0, 28)}"\`)
    }
  }

  return {
    pageScrollsSideways: doc.scrollWidth > vw + 1,
    docScrollWidth: doc.scrollWidth, viewport: vw,
    offenders, tinyTargets, tinyExamples, tinyText, tinyTextExamples,
  }
}`

async function main() {
  const externalBase = process.env.AUDIT_BASE_URL?.replace(/\/$/, '')
  const { chromium } = await import('playwright')
  const browser = await chromium.launch({
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
    ...(process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {}),
  })
  const server = externalBase ? null : await serveDist(readFileSync(join(DIST, 'index.html')))
  const base = externalBase || `http://127.0.0.1:${server.address().port}`

  const failures = []
  const screenshotDir = process.env.BRIEF_SCREENSHOT_DIR
  if (screenshotDir) await mkdir(screenshotDir,{recursive:true})
  try {
    for (const vp of VIEWPORTS) {
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } })
      page.setDefaultTimeout(20000)
      for (const route of ROUTES) {
        try {
          const response = await page.goto(base + route, { waitUntil: 'domcontentloaded' })
          if (!response?.ok()) throw new Error('HTTP ' + (response?.status() ?? 'no response'))
          await page.waitForFunction(() => {
            const body = document.body
            return body && (body.querySelector('main') || body.querySelector('h1')) && body.innerText.trim().length > 100
          }, { timeout: 15000 })
          await page.waitForTimeout(350)
          if (await page.getByText("This page didn't load", { exact: false }).count()) throw new Error('Application error boundary rendered')
          // Interaction smoke checks, not just SSR/layout inspection.
          // These only change browser-local state and never write production data.
          if (route === '/') {
            await page.locator('#town-sections[data-ready="true"]').waitFor()
            if (screenshotDir) {
              await page.evaluate(()=>window.scrollTo(0,0))
              await page.screenshot({path:join(screenshotDir,vp.name+'-latest.png'),animations:'disabled'})
            }
            await page.getByRole('navigation',{name:'Browse town sections'}).getByRole('button',{name:'Explore',exact:true}).click()
            const question = page.locator('#know-the-lake')
            await question.waitFor({ state: 'visible', timeout: 15000 })
            if (screenshotDir) {
              await page.locator('#town-explore').scrollIntoViewIfNeeded()
              await page.screenshot({path:join(screenshotDir,vp.name+'-explore.png'),animations:'disabled'})
            }
            await page.waitForFunction(()=>new URLSearchParams(location.search).get('section')==='explore')
            const choices = question.getByRole('button')
            if (await choices.count() !== 3) throw new Error('Expected three daily question choices')
            await choices.first().click()
            await question.getByRole('status').waitFor({ state: 'visible' })
            if (await choices.first().getAttribute('aria-pressed') !== 'true') throw new Error('Question did not record the selected choice')
            await page.reload({ waitUntil: 'domcontentloaded' })
            await question.getByRole('status').waitFor({ state: 'visible', timeout: 15000 })
            if (await choices.first().getAttribute('aria-pressed') !== 'true') throw new Error('Question answer did not survive reload')
            console.log(`[${vp.name}] daily question answer and persistence: passed`)
          }
          if (route === '/events') {
            const weekend = page.getByRole('button', { name: 'This weekend', exact: true })
            const all = page.getByRole('button', { name: 'All dates', exact: true })
            await weekend.click()
            await page.waitForFunction(() => [...document.querySelectorAll('button')].some(el => el.textContent.trim() === 'This weekend' && el.getAttribute('aria-pressed') === 'true'))
            await all.click()
            await page.waitForFunction(() => [...document.querySelectorAll('button')].some(el => el.textContent.trim() === 'All dates' && el.getAttribute('aria-pressed') === 'true'))
            console.log(`[${vp.name}] date filter interaction: passed`)
          }
          const result = await page.evaluate(`(${AUDIT_FN})()`)
          const bad = result.pageScrollsSideways || result.offenders.length > 0
          const flag = bad ? 'FAIL' : 'ok  '
          console.log(`[${vp.name} ${vp.width}] ${flag} ${route}` +
            (result.pageScrollsSideways ? `  <-- PAGE SCROLLS SIDEWAYS (${result.docScrollWidth}px doc)` : '') +
            (result.tinyTargets > 15 ? `  tinyTargets=${result.tinyTargets}` : '') +
            (result.tinyText > 10 ? `  tinyText=${result.tinyText}` : ''))
          for (const o of result.offenders)
            console.log(`         overflow: <${o.tag}> right=${o.right} w=${o.width} cls="${o.cls}" "${o.text}"`)
          if (bad) failures.push({ vp: vp.name, route, result })
        } catch (e) {
          console.log(`[${vp.name}] ERROR ${route}: ${e.message.split('\n')[0]}`)
          failures.push({ vp: vp.name, route, error: e.message })
        }
      }
      // Test the two new public conversion paths with intercepted writes.
      // No actual signup, lead, notification or test email reaches production.
      if (new URL(base).hostname==='127.0.0.1' && process.env.BRIEF_TEST_CONVERSIONS==='1') {
        let stage='setup'
        const writes = []
        try {
          const cors = {'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'}
          for (const table of ['subscribers','advertiser_leads']) {
            await page.route('**/rest/v1/'+table+'**', async route => {
              const req=route.request()
              if(req.method()==='OPTIONS') return route.fulfill({status:204,headers:cors})
              if(req.method()==='POST') {
                writes.push({table,url:req.url(),body:req.postDataJSON(),prefer:req.headers()['prefer']||''})
                return route.fulfill({status:201,headers:{...cors,'content-type':'application/json'},body:'null'})
              }
              return route.continue()
            })
          }
          let notifications=0
          await page.route('**/functions/v1/notify-on-lead',async route=>{
            if(route.request().method()==='POST')notifications++
            return route.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:'{"ok":true}'})
          })
          await page.evaluate(()=>sessionStorage.removeItem('brief-campaign-v1'))
          stage='campaign navigation'
          await page.goto(base+'/events?campaign=qa-local-partner',{waitUntil:'domcontentloaded'})
          await page.getByRole('link',{name:'Get the Brief',exact:true}).first().click()
          stage='signup hydration'
          const signup=page.locator('#subscribe')
          await signup.locator('form[data-ready="true"]').waitFor()
          await signup.getByRole('textbox',{name:'Your email address'}).fill('brief-test@example.test')
          stage='signup submission'
          await signup.getByRole('button',{name:'Subscribe free'}).click()
          await signup.getByText('Thanks for your request.',{exact:true}).waitFor()
          const subscriber=writes.find(w=>w.table==='subscribers')
          if(!subscriber||subscriber.body.source!=='campaign:qa-local-partner'||subscriber.body.email!=='brief-test@example.test')throw new Error('Signup did not preserve campaign attribution')
          stage='advertiser discovery'
          await page.goto(base+'/',{waitUntil:'domcontentloaded'})
          await page.locator('nav[aria-label="Main navigation"] summary').click()
          await page.getByRole('link',{name:'For businesses · Advertise',exact:true}).click()
          stage='advertiser form hydration'
          await page.locator('form[data-ready="true"]').waitFor()
          await page.locator('#businessName').fill('Mock business')
          await page.locator('#contactName').fill('Mock contact')
          await page.locator('#email').fill('brief-test@example.test')
          await page.locator('#reach').selectOption('national')
          await page.locator('#markets').fill('Future eligible editions')
          await page.locator('#notes').fill('Mock product campaign')
          stage='advertiser inquiry submission'
          await page.getByRole('button',{name:'Submit Inquiry',exact:true}).click()
          await page.getByText('Thank you. Your inquiry has been recorded for review.',{exact:true}).waitFor()
          const lead=writes.find(w=>w.table==='advertiser_leads')
          if(!lead||lead.body.source!=='advertise_page'||lead.body.status!=='new'||new URL(lead.url).searchParams.has('select')||lead.prefer.includes('return=representation'))throw new Error('Lead submission must be insert-only')
          if(!lead.body.notes?.startsWith('Campaign interest: National network (future)\n')||!lead.body.notes.includes('Requested markets: Future eligible editions'))throw Error('Network interest was not recorded')
          stage='website service inquiry'
          await page.getByRole('button',{name:'Send another inquiry',exact:true}).click()
          await page.getByRole('link',{name:'Discuss a website →',exact:true}).click()
          if(await page.locator('#service').inputValue()!=='website'||await page.locator('#reach').count())throw new Error('Website inquiry must not include campaign targeting')
          await page.locator('#businessName').fill('Mock website prospect')
          await page.locator('#contactName').fill('Mock contact')
          await page.locator('#email').fill('brief-web-test@example.test')
          await page.locator('#notes').fill('Mock website project')
          await page.getByRole('button',{name:'Submit Inquiry',exact:true}).click()
          await page.getByText('Thank you. Your inquiry has been recorded for review.',{exact:true}).waitFor()
          const serviceLead=writes.filter(w=>w.table==='advertiser_leads').at(-1)
          if(!serviceLead?.body.notes?.startsWith('Service interest: Website design & care\n')||serviceLead.body.notes.includes('National network'))throw new Error('Service interest incorrectly routed')
          if(notifications!==0)throw new Error('Public lead form attempted to send a notification')
          console.log(`[${vp.name}] mocked campaign signup and advertiser inquiry: passed`)
        } catch(e) {
          console.log(`[${vp.name}] ERROR growth conversion checks (${stage}; intercepted ${writes.map(w=>w.table).join(',')||'none'}): ${e.message.split('\n')[0]}`)
          failures.push({vp:vp.name,route:'growth-conversion',error:e.message})
        }
      }
      // Deterministic event-to-venue and saved-plan journeys; no real writes.
      if (new URL(base).hostname==='127.0.0.1' && process.env.BRIEF_TEST_CONVERSIONS==='1') {
        let stage='discovery fixture'
        try {
          const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date())
          const today=['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-')
          const id='11111111-1111-4111-8111-111111111111'
          const second='22222222-2222-4222-8222-222222222222'
          const third='33333333-3333-4333-8333-333333333333'
          const record={id,title:'Live Music: Test Acoustic Trio',event_date:today,event_time:'18:00:00',performer:'Test Acoustic Trio',category:'events',summary:'Wrong venue from generated text',content:'',original_url:'https://organizer.example.test/concert',geo_tier:1,geo_label:'Lake Geneva',metadata:{venue:'Test Lakefront Hall',address:'1 Example Street',original_event_date:today},source:{name:'Test organizer'}}
          let removed=false
          const fishDate=new Date(today+'T12:00:00Z');fishDate.setUTCDate(fishDate.getUTCDate()+2);const fishDay=fishDate.toISOString().slice(0,10)
          const fish={...record,id:'44444444-4444-4444-8444-444444444444',title:'Fish Fry - Test Listing',performer:null,category:'dining',event_date:fishDay,event_time:null,metadata:{venue:'Test Lakefront Hall',original_event_date:fishDay}}
          const fixture=[record,{...record,id:second,title:'Community Art Evening',performer:null,category:'arts',event_time:'19:00:00'},{...record,id:third,title:'Live Music: Another Venue',performer:null,metadata:{venue:'Other Hall',original_event_date:today}},fish]
          await page.route('**/rest/v1/content_queue**',async route=>{
            const req=route.request(),url=new URL(req.url())
            const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,OPTIONS','content-type':'application/json'}
            if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors})
            if(req.method()!=='GET')return route.abort()
            const match=url.searchParams.get('id')
            let rows=removed?fixture.filter(r=>r.id!==id):fixture
            if(url.searchParams.get('event_date')==='is.null')rows=[]
            if(match?.startsWith('eq.'))rows=rows.filter(r=>r.id===match.slice(3))
            if(match?.startsWith('in.'))rows=rows.filter(r=>match.includes(r.id))
            return route.fulfill({status:200,headers:cors,body:JSON.stringify(req.headers()['accept']?.includes('object+json')?rows[0]||null:rows)})
          })
          await page.goto(base+'/events?when=today&category=music',{waitUntil:'domcontentloaded'})
          await page.getByRole('heading',{name:'Live Music: Test Acoustic Trio',exact:true}).waitFor()
          if(await page.getByRole('heading',{name:'Community Art Evening',exact:true}).count())throw Error('Live music filter showed unrelated event')
          stage='search and save'
          await page.getByRole('searchbox',{name:'Search events, venues or performers'}).fill('Test Acoustic')
          await page.waitForFunction(()=>new URLSearchParams(location.search).get('q')==='Test Acoustic')
          await page.getByRole('button',{name:'Save event: Live Music: Test Acoustic Trio',exact:true}).click()
          await page.getByRole('button',{name:'Remove saved event: Live Music: Test Acoustic Trio',exact:true}).waitFor()
          await page.getByRole('button',{name:/^My Plans/}).click()
          await page.getByRole('heading',{name:'My Plans',exact:true}).waitFor()
          await page.getByRole('heading',{name:'Live Music: Test Acoustic Trio',exact:true}).waitFor()
          await page.reload({waitUntil:'domcontentloaded'})
          await page.getByRole('button',{name:'Remove saved event: Live Music: Test Acoustic Trio',exact:true}).waitFor()
          stage='event detail'
          await page.getByRole('link',{name:/Live Music: Test Acoustic Trio/}).first().click()
          await page.getByRole('heading',{name:'Plan your visit',exact:true}).waitFor()
          if(!page.url().startsWith(base+'/events/'+id))throw Error('Event link left Brief')
          if(await page.getByText('Wrong venue from generated text',{exact:false}).count())throw Error('Generated venue error republished')
          if(!await page.getByRole('link',{name:'Original listing / booking information'}).getAttribute('href'))throw Error('Organizer credit missing')
          const detailLayout=await page.evaluate('('+AUDIT_FN+')()')
          if(detailLayout.pageScrollsSideways||detailLayout.offenders.length)throw Error('Event detail overflows phone')
          stage='venue discovery'
          await page.getByRole('link',{name:'Test Lakefront Hall',exact:true}).first().click()
          await page.getByRole('heading',{name:'Test Lakefront Hall',exact:true}).waitFor()
          await page.getByRole('heading',{name:'Community Art Evening',exact:true}).waitFor()
          if(await page.getByRole('heading',{name:'Live Music: Another Venue',exact:true}).count())throw Error('Unrelated venue displayed')
          stage='unavailable saved record'
          removed=true
          await page.goto(base+'/events?view=saved',{waitUntil:'domcontentloaded'})
          await page.getByText('Current listing unavailable — details may have changed.',{exact:true}).waitFor()
          await page.getByRole('button',{name:'Remove saved event: Live Music: Test Acoustic Trio',exact:true}).click()
          await page.getByRole('heading',{name:'Nothing saved yet',exact:true}).waitFor()
          console.log('['+vp.name+'] mocked event discovery, search, persistent save, venue and unavailable-record checks: passed')
        }catch(e){
          console.log('['+vp.name+'] ERROR discovery checks ('+stage+'): '+e.message.split('\n')[0])
          failures.push({vp:vp.name,route:'event-discovery',error:e.message})
        }
      }
      if (new URL(base).hostname==='127.0.0.1' && process.env.BRIEF_TEST_CONVERSIONS==='1') {
        let stage='town homepage hydration'
        try {
          await page.goto(base+'/',{waitUntil:'domcontentloaded'})
          const discover=page.locator('#discover')
          const search=discover.locator('input[data-ready="true"]')
          await search.waitFor()
          await discover.getByRole('heading',{name:/^(Good (morning|afternoon|evening)|Welcome home), Lake Geneva\.$/}).waitFor()
          await discover.getByText('The Riviera · April 2025',{exact:true}).waitFor()
          await discover.getByRole('link',{name:'CC BY-SA 4.0',exact:true}).waitFor()
          await page.locator('[data-lake-signature] .lake-line').waitFor({state:'visible'})
          await page.locator('[data-latest-date]').waitFor()
          const townDate = await discover.locator('[data-town-date]').textContent()
          const latestDate = await page.locator('[data-latest-date]').textContent()
          if(townDate !== latestDate)throw Error('Welcome and Latest disagree about the town date')
          const fold = await page.evaluate(()=>({top:document.querySelector('#latest').getBoundingClientRect().top, height:window.innerHeight, color:getComputedStyle(document.querySelector('#discover-title')).color}))
          if(fold.top > fold.height*0.72)throw Error('Latest is too far down the first phone screen: '+JSON.stringify(fold))
          if(fold.color !== 'rgb(36, 72, 92)')throw Error('Lake Geneva masthead is not using lake navy: '+fold.color)
          const townNav=page.getByRole('navigation',{name:'Browse town sections'})
          await page.locator('#town-sections[data-ready="true"]').waitFor()
          stage='live panel'
          await townNav.getByRole('button',{name:'Live',exact:true}).click()
          await page.locator('#town-live').waitFor({state:'visible'})
          await page.locator('#town-live').getByRole('region',{name:"On today's calendar"}).getByRole('link',{name:/Community Art Evening/}).waitFor()
          if(await page.locator('#latest').isVisible())throw Error('Latest was not hidden on mobile')
          stage='later panel'
          await townNav.getByRole('button',{name:'Later',exact:true}).click()
          await page.locator('#town-later').waitFor({state:'visible'})
          await page.locator('#town-later').getByRole('link',{name:/This weekend/}).waitFor()
          stage='weekend planner'
          const planner=page.getByRole('region',{name:'Weekend planner'})
          await planner.getByRole('button',{name:'Today',exact:true}).click()
          await planner.getByRole('link',{name:/Community Art Evening/}).waitFor()
          await planner.getByRole('button',{name:'7 days',exact:true}).click()
          await planner.getByRole('link',{name:/Fish Fry - Test Listing/}).waitFor()
          stage='explore panel'
          await townNav.getByRole('button',{name:'Explore',exact:true}).click()
          const explore=page.locator('#town-explore')
          await explore.waitFor({state:'visible'})
          await explore.getByRole('heading',{name:'The community notebook',exact:true}).waitFor()
          await explore.getByRole('region',{name:'Daily local discoveries'}).waitFor()
          stage='passport persistence'
          const passport=explore.getByRole('region',{name:'Your local passport'})
          await passport.getByRole('button',{name:'Mark complete: Walk a stretch of the Shore Path',exact:true}).click()
          await passport.getByRole('button',{name:'Unmark: Walk a stretch of the Shore Path',exact:true}).waitFor()
          await page.reload({waitUntil:'domcontentloaded'})
          await passport.getByRole('button',{name:'Unmark: Walk a stretch of the Shore Path',exact:true}).waitFor()
          await passport.getByRole('button',{name:'Unmark: Walk a stretch of the Shore Path',exact:true}).click()
          await explore.getByRole('region',{name:'Local photographs and then and now'}).waitFor()
          await explore.getByRole('region',{name:'Local photographs and then and now'}).getByText(/Then & Now · Yerkes Observatory/).click()
          await explore.getByText('Yerkes Observatory · September 22, 2023',{exact:true}).waitFor()
          const discoveryOrder=await explore.evaluate(el=>el.querySelector('[aria-label="Daily local discoveries"]').getBoundingClientRect().top < el.querySelector('[aria-label="Browse local categories"]').getBoundingClientRect().top)
          if(!discoveryOrder)throw Error('Categories appear before discoveries')
          const layout=await page.evaluate('('+AUDIT_FN+')()')
          if(layout.pageScrollsSideways||layout.offenders.length)throw Error('Explore overflows on phone')
          stage='latest panel'
          await townNav.getByRole('button',{name:'Latest',exact:true}).click()
          await page.locator('#latest').waitFor({state:'visible'})
          await page.getByRole('region',{name:'Daily local discoveries'}).waitFor()
          await page.getByRole('region',{name:'A note from our neighbors'}).waitFor()
          const agenda=page.getByRole('region',{name:'Make a little plan'})
          await agenda.getByRole('link',{name:/Community Art Evening/}).waitFor()
          const order=await page.evaluate(()=>document.querySelector('[data-resident-news]').getBoundingClientRect().top < document.querySelector('[aria-label="Daily local discoveries"]').getBoundingClientRect().top)
          if(!order)throw Error('Local news buried below long discovery block')
          stage='event listing search'
          await search.fill('Community Art Evening')
          await discover.getByRole('link',{name:/Community Art Evening/}).first().waitFor({state:'visible'})
          stage='search examples'
          const examples=discover.getByRole('group',{name:'Try a local search'})
          await examples.getByRole('button',{name:'Fish fry',exact:true}).waitFor()
          await examples.getByRole('button',{name:'Weekend',exact:true}).click()
          if(await search.inputValue()!=='weekend')throw Error('Example did not fill the search')
          await discover.getByRole('link',{name:/This weekend Make a plan/}).waitFor()
          if(!await discover.locator('a[href*="when=weekend"]').count())throw Error('Weekend search did not use date filter')
          await examples.getByRole('button',{name:'Live music',exact:true}).click()
          await discover.getByRole('link',{name:/Live Music: Another Venue/}).first().waitFor()
          await search.fill('live music at Other Hall')
          await discover.getByRole('link',{name:/Live Music: Another Venue/}).first().waitFor()
          if(!await discover.locator('a[href*="category=music"][href*="q=other"]').count())throw Error('Natural music search lost the venue filter')
          await search.fill('Community Art Evenng')
          await discover.getByRole('link',{name:/Community Art Evening/}).first().waitFor()
          await examples.getByRole('button',{name:'Fish fry',exact:true}).click()
          if(await search.inputValue()!=='fish fry')throw Error('Fish fry shortcut did not populate query')
          stage='topic search'
          await discover.getByRole('link',{name:/^Fish fry Find the Friday fish fry guide/i}).waitFor()
          await discover.getByRole('link',{name:/Fish Fry - Test Listing/}).first().waitFor()
          await discover.getByRole('button',{name:'Search',exact:true}).click()
          await discover.getByRole('link',{name:/View all 1 matching events/}).click()
          await page.getByRole('heading',{name:'Fish Fry - Test Listing',exact:true}).waitFor()
          await page.goBack({waitUntil:'domcontentloaded'})
          await search.waitFor()
          await search.fill('fish fry')
          await discover.getByRole('button',{name:'Clear local search'}).click()
          await search.waitFor()
          stage='directory search handoff'
          await search.fill('Test Bakery')
          await discover.getByRole('link',{name:/^Search local businesses for/}).click()
          const directorySearch=page.getByRole('searchbox',{name:'Search local businesses'})
          await directorySearch.waitFor()
          await page.waitForFunction(()=>new URLSearchParams(location.search).get('q')==='Test Bakery')
          if(await directorySearch.inputValue()!=='Test Bakery')throw Error('Directory did not preserve homepage search')
          stage='dining finder'
          await page.route('**/rest/v1/business_profiles**',async route=>{
            const req=route.request(),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,OPTIONS','content-type':'application/json'}
            if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors})
            const rows=[{id:'55555555-5555-4555-8555-555555555555',name:'Test Lakeside Cafe',category:'dining',address:'1 Example Street',description:'Cafe',status:'active'},{id:'66666666-6666-4666-8666-666666666666',name:'Test Repair',category:'service',address:'2 Example Street',status:'active'}].filter(row=>{const id=new URL(req.url()).searchParams.get('id');return !id||id==='eq.'+row.id})
            return route.fulfill({status:200,headers:cors,body:JSON.stringify(req.headers()['accept']?.includes('object+json')?null:rows)})
          })
          await page.goto(base+'/eats',{waitUntil:'domcontentloaded'})
          const finder=page.getByRole('region',{name:'Find somewhere to eat'})
          await finder.getByRole('link',{name:/Test Lakeside Cafe/}).waitFor()
          if(await finder.getByText('Test Repair',{exact:true}).count())throw Error('Non-dining listing in dining finder')
          stage='shareable dining listing'
          await finder.getByRole('link',{name:/Test Lakeside Cafe/}).click()
          await page.getByRole('heading',{name:'Test Lakeside Cafe',exact:true}).waitFor()
          if(!page.url().includes('place=55555555-5555-4555-8555-555555555555'))throw Error('Place link did not preserve exact record')
          if(await page.getByRole('heading',{name:'Test Repair',exact:true}).count())throw Error('Unrelated business on focused listing')
          await page.getByRole('button',{name:'Share this place: Test Lakeside Cafe',exact:true}).waitFor()
          stage='favorite persistence'
          await page.getByRole('button',{name:'Save favorite: Test Lakeside Cafe',exact:true}).click()
          await page.getByRole('button',{name:'Remove favorite: Test Lakeside Cafe',exact:true}).waitFor()
          await page.reload({waitUntil:'domcontentloaded'})
          await page.getByRole('button',{name:'Remove favorite: Test Lakeside Cafe',exact:true}).waitFor()
          await page.getByRole('button',{name:'Remove favorite: Test Lakeside Cafe',exact:true}).click()
          await page.goBack({waitUntil:'domcontentloaded'})
          await finder.getByRole('searchbox',{name:'Search places to eat'}).fill('no match')
          await finder.getByText(/No matching dining places/).waitFor()
          stage='fish fry guide'
          await page.goto(base+'/eats/fish-fry',{waitUntil:'domcontentloaded'})
          await page.getByRole('region',{name:'Upcoming fish fry events'}).getByRole('link',{name:/Fish Fry - Test Listing/}).waitFor()
          stage='shareable neighbor note'
          await page.route('**/rest/v1/community_submissions**',async route=>{
            const req=route.request(),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,OPTIONS','content-type':'application/json'}
            if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors})
            const rows=[{id:'77777777-7777-4777-8777-777777777777',subject_name:'A lovely local note',body:'Thank you to the neighbors.',category:'people',submitter_name:'The Brief Editors',created_at:new Date().toISOString()}].filter(row=>{const id=new URL(req.url()).searchParams.get('id');return !id||id==='eq.'+row.id})
            return route.fulfill({status:200,headers:cors,body:JSON.stringify(rows)})
          })
          await page.goto(base+'/community/local-love?note=77777777-7777-4777-8777-777777777777',{waitUntil:'domcontentloaded'})
          await page.getByRole('button',{name:'Share this note: A lovely local note',exact:true}).waitFor()
          await page.goto(base+'/community/local-love?note=88888888-8888-4888-8888-888888888888',{waitUntil:'domcontentloaded'})
          await page.getByText('This note is unavailable or no longer published.',{exact:true}).waitFor()
          stage='public bulletin board'
          let boardRead=false
          await page.route('**/rest/v1/community_posts**',async route=>{
            const req=route.request(),u=new URL(req.url()),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,OPTIONS','content-type':'application/json'}
            if(u.searchParams.get('slug')!=='like.notice-%')return route.continue()
            if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors})
            if(req.method()!=='GET')return route.abort()
            if(u.searchParams.get('status')!=='eq.published'||u.searchParams.get('city_id')!=='eq.default'||u.searchParams.get('category')!=='eq.neighbor_notes')throw Error('Board query not restricted to public notices in this city')
            boardRead=true
            const row={id:'99999999-9999-4999-8999-999999999999',slug:'notice-fundraiser-99999999-9999-4999-8999-999999999999',title:'Test neighborhood fundraiser',body_md:'Join the community gathering at a public venue.',published_at:new Date(Date.now()-3600000).toISOString()}
            return route.fulfill({status:200,headers:cors,body:JSON.stringify([row,{...row,id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',slug:'notice-garage-sale-aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',title:'Expired test notice',published_at:new Date(Date.now()-16*86400000).toISOString()},{...row,id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',slug:'ordinary-post',title:'Unrelated test post'}])})
          })
          await page.goto(base+'/?section=explore#neighborhood-board',{waitUntil:'domcontentloaded'})
          const board=page.getByRole('region',{name:'Neighborhood bulletin board'})
          await board.getByRole('heading',{name:'Test neighborhood fundraiser',exact:true}).waitFor()
          if(!boardRead)throw Error('Board query fixture was not used')
          if(await board.getByText('Expired test notice',{exact:true}).count()||await board.getByText('Unrelated test post',{exact:true}).count())throw Error('Expired or unrelated content displayed')
          await board.getByRole('combobox',{name:'Browse notices'}).selectOption('garage-sale')
          await board.getByText(/No current garage sales listed/).waitFor()
          stage='private notice submission'
          let sentNotice=null
          await page.route('**/functions/v1/submit-community**',async route=>{
            const req=route.request(),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS','content-type':'application/json'}
            if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors})
            sentNotice=req.postDataJSON()
            return route.fulfill({status:200,headers:cors,body:'{"success":true}'})
          })
          await board.getByRole('link',{name:'Share a neighborhood notice',exact:true}).click()
          await page.getByRole('combobox',{name:'Notice type'}).selectOption('fundraiser')
          await page.locator('#tip-body').fill('A fictional fixture for a public neighborhood fundraiser.')
          await page.getByRole('button',{name:'Send notice for review',exact:true}).click()
          await page.getByText('Notice request received for editorial review.',{exact:true}).waitFor()
          if(sentNotice?.kind!=='tip'||!sentNotice?.body?.startsWith('Neighborhood board · fundraiser\n'))throw Error('Notice did not enter the private tip workflow')
          stage='private business update'
          sentNotice=null
          await page.goto(base+'/submit?kind=tip&topic=business',{waitUntil:'domcontentloaded'})
          await page.locator('form[data-ready="true"]').getByLabel('Business name',{exact:true}).fill('Fixture Lakeside Cafe')
          await page.locator('#tip-body').fill('A fictional fixture for a new seasonal menu.')
          await page.getByRole('button',{name:'Send business update',exact:true}).click()
          await page.getByText('Business update received for editorial review.',{exact:true}).waitFor()
          if(sentNotice?.kind!=='tip'||!sentNotice?.body?.startsWith('Business update: Fixture Lakeside Cafe\n'))throw Error('Business update did not enter private intake')
          stage='approved business story sharing'
          const publicStoryId='11111111-1111-4111-8111-111111111111'
          const publishedFixture={id:publicStoryId,business_id:'55555555-5555-4555-8555-555555555555',business_name:'Test Lakeside Cafe',story_type:'seasonal_update',headline:'A fixture story from Main Street',body:'A reviewed public fixture story about a local business.',photo_url:null,source_citation:'Reviewed fixture source',published_at:new Date(Date.now()-3600000).toISOString()}
          let publicStoryReads=0
          await page.route('**/functions/v1/public-business-stories**',async route=>{
            const req=route.request(),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS','content-type':'application/json'}
            if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors})
            const payload=req.postDataJSON()
            if(payload.city_id!=='default')throw Error('Public stories query lacks city scope')
            publicStoryReads++
            const rows=(!payload.id||payload.id===publicStoryId)&&(!payload.business_id||payload.business_id===publishedFixture.business_id)?[publishedFixture]:[]
            return route.fulfill({status:200,headers:cors,body:JSON.stringify({stories:rows})})
          })
          await page.goto(base+'/businesses?story='+publicStoryId,{waitUntil:'domcontentloaded'})
          await page.getByRole('heading',{name:publishedFixture.headline,exact:true}).waitFor()
          await page.getByText(publishedFixture.body,{exact:true}).waitFor()
          await page.getByRole('button',{name:'Share this story',exact:true}).waitFor()
          stage='branded graphic export'
          const kit=page.getByRole('region',{name:'Feature sharing kit'})
          await kit.getByRole('button',{name:/Show a little hometown pride/}).click()
          await kit.getByRole('button',{name:'Create graphic',exact:true}).click()
          const art=kit.locator('img[data-feature-graphic]')
          await art.waitFor()
          await art.evaluate(img=>img.decode())
          if(await art.evaluate(img=>img.naturalWidth!==1080||img.naturalHeight!==1350))throw Error('Wrong portrait graphic dimensions')
          const download=kit.getByRole('link',{name:'Save PNG',exact:true})
          if(!/brief-test-lakeside-cafe-portrait\.png$/.test(await download.getAttribute('download')))throw Error('Wrong graphic filename')
          if(!(await download.getAttribute('href')).startsWith('blob:'))throw Error('Not a generated image asset')
          if(screenshotDir)await kit.screenshot({path:join(screenshotDir,vp.name+'-feature-sharing.png'),animations:'disabled'})
          await kit.getByRole('button',{name:/Story 1080/}).click()
          await kit.getByRole('button',{name:'Create graphic',exact:true}).click()
          await art.waitFor();await art.evaluate(img=>img.decode())
          if(await art.evaluate(img=>img.naturalHeight!==1920))throw Error('Wrong story graphic dimensions')
          await kit.getByRole('button',{name:'Copy feature caption',exact:true}).click()
          await kit.getByRole('status').filter({hasText:/Feature caption copied|Select the caption below/}).waitFor()
          stage='approved business story sharing'
          await page.getByRole('button',{name:'Copy share caption',exact:true}).click()
          await page.getByRole('status').filter({hasText:/Share caption copied|Copy the caption below/}).waitFor()
          await page.getByRole('link',{name:'Find Test Lakeside Cafe in the directory →',exact:true}).click()
          await page.getByRole('heading',{name:'Test Lakeside Cafe',exact:true}).waitFor()
          await page.getByRole('region',{name:'Published business stories'}).getByRole('heading',{name:publishedFixture.headline,exact:true}).waitFor()
          await page.goto(base+'/businesses?story=22222222-2222-4222-8222-222222222222',{waitUntil:'domcontentloaded'})
          await page.getByText('This story is unavailable or no longer published.',{exact:true}).waitFor()
          if(await page.getByText(publishedFixture.body,{exact:true}).count())throw Error('Unrelated story on focused page')
          if(publicStoryReads<3)throw Error('Public story fixtures were not queried')
          console.log('['+vp.name+'] resident flow, community features, private business intake and approved story sharing: passed')
        } catch(e) {
          console.log('['+vp.name+'] ERROR town discovery ('+stage+'): '+e.message.slice(0,1200))
          failures.push({vp:vp.name,route:'town-discovery',error:e.message})
        }
      }
      await page.close()
    }
    if (screenshotDir) {
      const desktop = await browser.newPage({viewport:{width:1440,height:1000}})
      try {
        await desktop.goto(base+'/',{waitUntil:'domcontentloaded'})
        await desktop.locator('#town-sections[data-ready="true"]').waitFor()
        await desktop.locator('#town-live').waitFor({state:'visible'})
        await desktop.locator('#latest').waitFor({state:'visible'})
        await desktop.locator('#town-later').waitFor({state:'visible'})
        await desktop.screenshot({path:join(screenshotDir,'desktop-latest.png'),animations:'disabled'})
      } finally { await desktop.close() }
    }
  } finally {
    server?.close()
    await browser.close()
  }
  console.log(`\n${failures.length} route/viewport combinations with layout failures`)
  // Nonzero exit so CI can gate on this: a page that scrolls sideways on a phone
  // is a shipped defect for the majority of this site's readers, not a nit.
  process.exit(failures.length ? 1 : 0)
}

main().catch((e) => { console.error(e); process.exit(1) })
