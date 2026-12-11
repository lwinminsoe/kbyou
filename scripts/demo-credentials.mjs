// Gives every synthetic demo account its own strong password.
//   npm run demo:credentials
// Outputs (both git-ignored):
//   demo-credentials.local.md        plaintext list to share privately with teammates
//   supabase/demo-passwords.local.sql bcrypt hashes only, for the hosted Supabase SQL editor
// Also applies the new passwords to the LOCAL database (docker container supabase_db_kbyou).
import { execFileSync } from 'node:child_process'
import { randomInt } from 'node:crypto'
import { writeFileSync } from 'node:fs'

const ACCOUNTS = [
  ['mali@demo.kbyou.app', 'Mali (Demo) — student, organizes Open jam night'],
  ['kenji@demo.kbyou.app', 'Kenji (Demo) — new international student'],
  ['ploy@demo.kbyou.app', 'Ploy (Demo) — verified organizer'],
  ['aung@demo.kbyou.app', 'Aung (Demo) — student'],
  ['lin@demo.kbyou.app', 'Ajarn Lin (Demo) — teacher, verified organizer'],
  ['mod@demo.kbyou.app', 'Moderator (Demo) — moderator dashboard'],
  ['sofia@demo.kbyou.app', 'Sofia (Demo) — exchange student'],
  ['nat@demo.kbyou.app', 'Nat (Demo) — final-year student'],
]

// 4 groups of 5 from an unambiguous alphabet ≈ 110 bits of entropy.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const password = () => Array.from({ length: 4 }, () =>
  Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')).join('-')

const psql = (sql) => execFileSync('docker', ['exec', '-i', 'supabase_db_kbyou', 'psql', '-U', 'postgres', '-tA', '-v', 'ON_ERROR_STOP=1'],
  { input: sql, encoding: 'utf8' }).trim()

// --hosted: separate credentials for the hosted project; the local database is not touched.
const HOSTED = process.argv.includes('--hosted')
const suffix = HOSTED ? '.hosted' : ''
const rows = ACCOUNTS.map(([email, who]) => ({ email, who, pw: password() }))
const q = (s) => `'${s.replaceAll("'", "''")}'`

// Hash with pgcrypto bcrypt (same algorithm GoTrue verifies).
for (const r of rows) r.hash = psql(`select extensions.crypt(${q(r.pw)}, extensions.gen_salt('bf', 10));`)

const updates = rows.map((r) => `update auth.users set encrypted_password = ${q(r.hash)}, updated_at = now() where email = ${q(r.email)};`).join('\n')
if (!HOSTED) psql(updates)

writeFileSync(new URL(`../supabase/demo-passwords${suffix}.local.sql`, import.meta.url),
  `-- KBYOU demo account passwords (bcrypt hashes only). Run AFTER supabase/seed.sql on the hosted project.\n${updates}\n`)

writeFileSync(new URL(`../demo-credentials${suffix}.local.md`, import.meta.url), `# KBYOU demo accounts${HOSTED ? ' (HOSTED project)' : ' (local)'} — PRIVATE

Synthetic accounts for team testing only. Share privately (e.g. a direct message), never in a public channel,
README, slide or screenshot. Regenerate any time with \`npm run demo:credentials\`.

Generated: ${new Date().toISOString()}

| Account | Email | Password |
|---|---|---|
${rows.map((r) => `| ${r.who} | ${r.email} | \`${r.pw}\` |`).join('\n')}
`)

console.log(HOSTED ? `Generated ${rows.length} hosted demo credentials (local database untouched).` : `Updated ${rows.length} local demo accounts.`)
console.log(`Wrote demo-credentials${suffix}.local.md and supabase/demo-passwords${suffix}.local.sql (both git-ignored).`)
