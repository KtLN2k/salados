import {readFileSync, writeFileSync} from 'node:fs'
const id = (process.argv[2] || process.env.D1_DATABASE_ID || '').trim()
if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) {
  throw new Error('Set D1_DATABASE_ID or run npm run cf:config -- <D1 database UUID>.')
}
const config = JSON.parse(readFileSync(new URL('../wrangler.example.json', import.meta.url)))
config.d1_databases[0].database_id = id
const target = new URL('../wrangler.jsonc', import.meta.url)
const body = JSON.stringify(config, null, 2) + '\n'
try {
  writeFileSync(target, body, {flag:'wx'})
} catch (err) {
  if (err.code !== 'EEXIST') throw err
  if (readFileSync(target,'utf8') !== body) throw new Error('Existing wrangler.jsonc differs. Review the target database before changing it.')
}
console.log('Local wrangler.jsonc is ready. No network or database operations were performed.')
