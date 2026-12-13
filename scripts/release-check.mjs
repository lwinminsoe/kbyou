// Release check: every gate, each browser phase on a freshly reset LOCAL database (disposable; never a hosted project).
//   node scripts/release-check.mjs
// Needs: local Supabase running (npx supabase start …), .env.local pointing at it.
// The summary is printed at the end, even when a step or the final cleanup fails,
// and saved to test-results/release-check.txt with the commit that was tested.
import { execSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const env = readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
if (!/VITE_SUPABASE_URL=http:\/\/(127\.0\.0\.1|localhost):/.test(env)) {
  console.error('Refusing to run: .env.local does not point at a local Supabase. These checks reset the database.')
  process.exit(2)
}

const run = (cmd) => execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20 })
const output = (e) => `${e.stdout ?? ''}${e.stderr ?? ''}` || String(e.message ?? e)
const firstLine = (text) => text.split('\n').map((l) => l.trim()).find(Boolean) ?? ''
const resetDatabase = () => { run('npx supabase db reset'); run('npm run demo:credentials') }

const results = []
function record(line) { results.push(line); console.log(line) }

function step(name, cmd, { reset = false } = {}) {
  const t = Date.now()
  let ok = true, out = '', stage = 'run'
  try {
    if (reset) { stage = 'database reset'; resetDatabase() }
    stage = 'run'
    out = run(cmd)
  } catch (e) { ok = false; out = output(e) }
  const secs = Math.round((Date.now() - t) / 1000)
  const summary = (out.match(/(\d+ passed[^\n]*|Tests\s+\d+ passed[^\n]*|\d+ passed, \d+ failed[^\n]*|\d+ failed[^\n]*|built in [^\n]*)/g) ?? []).join('; ')
  const why = ok ? '' : stage === 'database reset' ? `database reset failed: ${firstLine(out)}` : ''
  record(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${secs}s)  ${why || summary}`)
  if (!ok) console.log(out.split('\n').filter((l) => /✘|FAIL|Error|failed/.test(l)).slice(0, 30).join('\n'))
  return ok
}

function commitInfo() {
  try {
    const sha = run('git rev-parse --short HEAD').trim()
    const dirty = run('git status --porcelain').trim() ? ' (uncommitted changes)' : ''
    return `${sha}${dirty}`
  } catch { return 'unknown' }
}

const started = new Date()
const commit = commitInfo()
try {
  step('type-check + production build', 'npm run build')
  step('bundle has no dev-only hook', 'node -e "const fs=require(\'fs\');const f=fs.readdirSync(\'dist/assets\').filter(n=>n.endsWith(\'.js\')&&fs.readFileSync(\'dist/assets/\'+n,\'utf8\').includes(\'__kbyouSupabase\'));if(f.length){console.error(f);process.exit(1)}console.log(\'0 files\')"')
  step('unit tests', 'npm test')
  step('DB integration + RLS', 'npm run test:db', { reset: true })
  step('browser: desktop suites', 'npx playwright test --project=desktop --grep-invert "@smoke"', { reset: true })
  step('browser: smoke journeys (desktop)', 'npx playwright test e2e/smoke.spec.ts --project=desktop', { reset: true })
  step('browser: mobile suites', 'npx playwright test --project=mobile --grep-invert "@smoke"', { reset: true })
  step('browser: smoke journeys (mobile)', 'npx playwright test e2e/smoke.spec.ts --project=mobile', { reset: true })
} catch (e) {
  record(`FAIL  release check stopped unexpectedly: ${firstLine(output(e))}`)
} finally {
  // Leave the local demo in its clean seeded state. A failure here does not change the test results,
  // but it is reported so nobody demos from a database the tests have changed.
  try { resetDatabase(); record('OK    final database reset: demo data is back to its seeded state') }
  catch (e) { record(`WARN  final database reset failed, run "npx supabase db reset" and "npm run demo:credentials": ${firstLine(output(e))}`) }
}

const failed = results.some((r) => r.startsWith('FAIL'))
const report = [
  `Release check ${failed ? 'FAILED' : 'passed'}`,
  `Commit: ${commit}`,
  `Started: ${started.toISOString()}  Finished: ${new Date().toISOString()}`,
  '',
  ...results,
].join('\n')
console.log('\n' + report)
try {
  mkdirSync(new URL('../test-results/', import.meta.url), { recursive: true })
  writeFileSync(new URL('../test-results/release-check.txt', import.meta.url), report + '\n')
  console.log('\nSaved to test-results/release-check.txt')
} catch (e) { console.log(`\nCould not save the summary: ${firstLine(output(e))}`) }
process.exit(failed ? 1 : 0)
