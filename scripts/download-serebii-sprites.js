/* eslint-disable */
// Downloads all Champions Pokemon sprites from Serebii.
// Run with: node scripts/download-serebii-sprites.js
const { chromium } = require('playwright')
const https = require('https')
const http = require('http')
const fs = require('fs')
const path = require('path')
const { URL } = require('url')

const OUT_DIR = path.join(process.cwd(), 'public', 'images', 'champions')

function downloadFile(imgUrl, dest) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(imgUrl)
    const lib = parsed.protocol === 'https:' ? https : http
    const file = fs.createWriteStream(dest)
    lib.get(imgUrl, { headers: { 'Referer': 'https://www.serebii.net/' } }, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        file.close(); fs.unlinkSync(dest)
        return downloadFile(res.headers.location, dest).then(resolve).catch(reject)
      }
      if (res.statusCode !== 200) {
        file.close(); fs.unlinkSync(dest)
        return reject(new Error(`HTTP ${res.statusCode}`))
      }
      res.pipe(file)
      file.on('finish', () => file.close(resolve))
    }).on('error', (e) => { try { fs.unlinkSync(dest) } catch {} reject(e) })
  })
}

;(async () => {
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  })
  const page = await context.newPage()

  console.log('Loading Serebii Champions Pokemon page...')
  await page.goto('https://www.serebii.net/pokemonchampions/pokemon.shtml', {
    waitUntil: 'domcontentloaded',
    timeout: 30000,
  })
  await page.waitForTimeout(3000)

  // Collect all image srcs from the page
  const imgUrls = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('img'))
      .map((img) => img.src)
      .filter((src) => src && src.includes('serebii.net'))
  })

  await browser.close()

  console.log(`Found ${imgUrls.length} images on page`)

  // Filter to likely Pokemon sprite images (skip banners, icons, logos etc)
  const spriteUrls = imgUrls.filter((url) => {
    return /\/(pokedex-champions|champions)\/.+\.(png|jpg|gif)$/i.test(url)
  })

  console.log(`Filtered to ${spriteUrls.length} sprite URLs`)
  spriteUrls.forEach((u) => console.log(' ', u))

  if (spriteUrls.length === 0) {
    console.log('\nNo sprites matched filter. All image URLs:')
    imgUrls.forEach((u) => console.log(' ', u))
    return
  }

  for (const imgUrl of spriteUrls) {
    const filename = path.basename(new URL(imgUrl).pathname)
    const dest = path.join(OUT_DIR, filename)
    try {
      await downloadFile(imgUrl, dest)
      console.log(`✓ ${filename}`)
    } catch (e) {
      console.log(`✗ ${filename}: ${e.message}`)
    }
    await new Promise((r) => setTimeout(r, 150))
  }

  console.log('\nDone.')
})()
