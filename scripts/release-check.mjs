// Release check: every gate, each browser phase on a freshly reset LOCAL database (disposable; never a hosted project).
//   node scripts/release-check.mjs
// Needs: local Supabase running (npx supabase start …), .env.local pointing at it.
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const env = readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
if (!/VITE_SUPABASE_URL=http:\/\/(127\.0\.0\.1|localhost):/.test(env)) {
  console.error('Refusing to run: .env.local does not point at a local Supabase. These checks reset the database.')
  process.exit(2)
}

const results = []
function step(name, cmd, { reset = false } = {}) {
  if (reset) {
    execSync('npx supabase db reset', { stdio: 'ignore' })
    execSync('npm run demo:credentials', { stdio: 'ignore' })
  }
  const t = Date.now()
  let ok = true, out = ''
  try { out = execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20 }) }
  catch (e) { ok = false; out = `${e.stdout ?? ''}${e.stderr ?? ''}` }
  const summary = (out.match(/(\d+ passed[^\n]*|Tests\s+\d+ passed[^\n]*|\d+ passed, \d+ failed[^\n]*|built in [^\n]*)/g) ?? []).join('; ')
  results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${Math.round((Date.now() - t) / 1000)}s)  ${summary}`)
  console.log(results.at(-1))
  if (!ok) console.log(out.split('\n').filter((l) => /✘|FAIL|Error|failed/.test(l)).slice(0, 30).join('\n'))
  return ok
}

step('type-check + production build', 'npm run build')
step('bundle has no dev-only hook', 'node -e "const fs=require(\'fs\');const f=fs.readdirSync(\'dist/assets\').filter(n=>n.endsWith(\'.js\')&&fs.readFileSync(\'dist/assets/\'+n,\'utf8\').includes(\'__kbyouSupabase\'));if(f.length){console.error(f);process.exit(1)}console.log(\'0 files\')"')
step('unit tests', 'npm test')
step('DB integration + RLS', 'npm run test:db', { reset: true })
step('browser: desktop suites', 'npx playwright test --project=desktop --grep-invert "@smoke"', { reset: true })
step('browser: smoke journeys (desktop)', 'npx playwright test e2e/smoke.spec.ts --project=desktop', { reset: true })
step('browser: mobile suites', 'npx playwright test --project=mobile --grep-invert "@smoke"', { reset: true })
step('browser: smoke journeys (mobile)', 'npx playwright test e2e/smoke.spec.ts --project=mobile', { reset: true })
// Leave the local demo in its clean seeded state.
execSync('npx supabase db reset', { stdio: 'ignore' }); execSync('npm run demo:credentials', { stdio: 'ignore' })

console.log('\n' + results.join('\n'))
process.exit(results.some((r) => r.startsWith('FAIL')) ? 1 : 0)
