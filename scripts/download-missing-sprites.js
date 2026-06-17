/* eslint-disable */
// Downloads missing Champions sprite images from PokeAPI.
// Run with: node scripts/download-missing-sprites.js
const fs = require('fs')
const path = require('path')
const https = require('https')

const OUT_DIR = path.join(process.cwd(), 'public', 'images', 'champions')

// Map of PokeAPI name → local filename (only entries whose file doesn't already exist)
const MISSING = [
  // Base forms
  { name: 'vileplume',     file: '045.png' },
  { name: 'qwilfish',     file: '211.png' },
  { name: 'sceptile',     file: '254.png' },
  { name: 'blaziken',     file: '257.png' },
  { name: 'swampert',     file: '260.png' },
  { name: 'mawile',       file: '303.png' },
  { name: 'metagross',    file: '376.png' },
  { name: 'staraptor',    file: '398.png' },
  { name: 'musharna',     file: '518.png' },
  { name: 'scolipede',    file: '545.png' },
  { name: 'scrafty',      file: '560.png' },
  { name: 'eelektross',   file: '604.png' },
  { name: 'pyroar-male',  file: '668.png' },
  { name: 'malamar',      file: '687.png' },
  { name: 'barbaracle',   file: '689.png' },
  { name: 'dragalge',     file: '691.png' },
  { name: 'grimmsnarl',   file: '861.png' },
  { name: 'falinks',      file: '870.png' },
  { name: 'overqwil',     file: '904.png' },
  { name: 'houndstone',   file: '972.png' },
  { name: 'annihilape',   file: '979.png' },
  { name: 'gholdengo',    file: '1000.png' },
  // Standard megas (exist in PokeAPI)
  { name: 'sceptile-mega',  file: '254-m.png' },
  { name: 'blaziken-mega',  file: '257-m.png' },
  { name: 'swampert-mega',  file: '260-m.png' },
  { name: 'mawile-mega',    file: '303-m.png' },
  { name: 'metagross-mega', file: '376-m.png' },
]

// Champions-exclusive megas — sprites from Serebii (not available in PokeAPI)
// https://www.serebii.net/pokedex-champions/icon/{file}
const CHAMPIONS_MEGAS_SEREBII = [
  { file: '026-mx.png' },
  { file: '026-my.png' },
  { file: '398-m.png' },
  { file: '545-m.png' },
  { file: '560-m.png' },
  { file: '604-m.png' },
  { file: '668-m.png' },
  { file: '687-m.png' },
  { file: '689-m.png' },
  { file: '691-m.png' },
  { file: '870-m.png' },
]

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest)
    https.get(url, (res) => {
      if (res.statusCode === 302 || res.statusCode === 301) {
        file.close()
        fs.unlinkSync(dest)
        return downloadFile(res.headers.location, dest).then(resolve).catch(reject)
      }
      if (res.statusCode !== 200) {
        file.close()
        fs.unlinkSync(dest)
        return reject(new Error(`HTTP ${res.statusCode}`))
      }
      res.pipe(file)
      file.on('finish', () => file.close(resolve))
    }).on('error', (err) => {
      fs.unlinkSync(dest)
      reject(err)
    })
  })
}

async function fetchSpriteUrl(name) {
  const url = `https://pokeapi.co/api/v2/pokemon/${name}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`PokeAPI ${res.status} for ${name}`)
  const data = await res.json()
  const sprite = data.sprites?.front_default
  if (!sprite) throw new Error(`No front_default sprite for ${name}`)
  return sprite
}

;(async () => {
  const toDownload = MISSING.filter((m) => !fs.existsSync(path.join(OUT_DIR, m.file)))
  console.log(`${toDownload.length} sprites to download (${MISSING.length - toDownload.length} already present)\n`)

  for (const { name, file } of toDownload) {
    const dest = path.join(OUT_DIR, file)
    try {
      const spriteUrl = await fetchSpriteUrl(name)
      await downloadFile(spriteUrl, dest)
      console.log(`✓ ${name} → ${file}`)
    } catch (err) {
      console.log(`✗ ${name}: ${err.message}`)
    }
    await new Promise((r) => setTimeout(r, 200))
  }

  console.log('\nDone.')
})()
