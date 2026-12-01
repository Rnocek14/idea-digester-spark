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
import { readFile } from 'node:fs/promises'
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
            const question = page.locator('#know-the-lake')
            await question.waitFor({ state: 'visible', timeout: 15000 })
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
          await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',route=>route.fulfill({status:200,contentType:'application/javascript',body:'window.turnstile={render:(el,opts)=>{const b=document.createElement("button");b.type="button";b.textContent="Mock human verification";b.onclick=()=>opts.callback("mock-captcha");el.appendChild(b);return "mock-id"},remove:()=>{}}'}))
          const optIn=[]
          await page.route('**/functions/v1/brief-subscribe',async route=>{
            const req=route.request()
            if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors})
            if(req.method()!=='POST')return route.abort()
            optIn.push(req.postDataJSON())
            const data=req.postDataJSON().action==='confirm'?{confirmed:true}:{accepted:true}
            return route.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(data)})
          })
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
          await signup.getByRole('button',{name:'Mock human verification'}).click()
          await signup.getByRole('button',{name:'Subscribe free'}).click()
          await signup.getByText('Thanks for your request.',{exact:true}).waitFor()
          const subscriber=optIn.find(w=>w.action==='request')
          if(!subscriber||subscriber.source!=='campaign:qa-local-partner'||subscriber.email!=='brief-test@example.test'||subscriber.challenge!=='mock-captcha'||subscriber.consent!=='weekly-v1')throw new Error('Signup did not preserve campaign attribution and consent')
          if(writes.some(w=>w.table==='subscribers'))throw new Error('Public signup bypassed confirmation endpoint')
          stage='explicit confirmation'
          await page.goto(base+'/confirm-subscription#token='+'a'.repeat(64),{waitUntil:'domcontentloaded'})
          await page.getByRole('button',{name:'Confirm subscription',exact:true}).waitFor()
          if(optIn.some(w=>w.action==='confirm'))throw new Error('GET activated subscriber')
          await page.getByRole('button',{name:'Confirm subscription',exact:true}).click()
          await page.getByText("Your email is confirmed.",{exact:false}).waitFor()
          if(optIn.filter(w=>w.action==='confirm').length!==1)throw new Error('Confirmation action missing or repeated')
          stage='advertiser form hydration'
          await page.goto(base+'/advertise',{waitUntil:'domcontentloaded'})
          await page.locator('form[data-ready="true"]').waitFor()
          await page.locator('#businessName').fill('Mock business')
          await page.locator('#contactName').fill('Mock contact')
          await page.locator('#email').fill('brief-test@example.test')
          stage='advertiser inquiry submission'
          await page.getByRole('button',{name:'Submit Inquiry',exact:true}).click()
          await page.getByText('Thank you. Your inquiry has been recorded for review.',{exact:true}).waitFor()
          const lead=writes.find(w=>w.table==='advertiser_leads')
          if(!lead||lead.body.source!=='advertise_page'||lead.body.status!=='new'||new URL(lead.url).searchParams.has('select')||lead.prefer.includes('return=representation'))throw new Error('Lead submission must be insert-only')
          if(notifications!==0)throw new Error('Public lead form attempted to send a notification')
          console.log(`[${vp.name}] mocked campaign signup and advertiser inquiry: passed`)
        } catch(e) {
          console.log(`[${vp.name}] ERROR growth conversion checks (${stage}; intercepted ${writes.map(w=>w.table).join(',')||'none'}): ${e.message.split('\n')[0]}`)
          failures.push({vp:vp.name,route:'growth-conversion',error:e.message})
        }
      }
      await page.close()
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
