import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const sw = readFileSync('sw.js', 'utf8').replace(/riftdrive-[\da-f]{12}/, 'riftdrive-VERSION')
const hash = createHash('sha256').update(sw)
for (const match of sw.matchAll(/'([\w./-]+\.(?:svg|html|css|js|png|webmanifest|woff2))'/g))
  hash.update(readFileSync(match[1]))
const rev = hash.digest('hex').slice(0, 12)
writeFileSync('sw.js', sw.replace('VERSION', rev))
console.log('Release ' + rev)
