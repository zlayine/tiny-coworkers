// Only fixed vocabulary and bounded numbers cross the browser boundary.
// Never execute shell text or interpolate its arguments into a label.
const commands = [
  [/^git grep\b/, 'Searching code', 'Searched code'],
  [/^git apply --check\b/, 'Checking a patch', 'Checked a patch'],
  [/^git apply\b/, 'Applying a patch', 'Ran Git apply'],
  [/^git fetch\b/, 'Fetching Git references', 'Fetched Git references'],
  [/^git status\b/, 'Checking Git status', 'Checked Git status'],
  [/^git diff --check\b/, 'Checking diff formatting', 'Checked diff formatting'],
  [/^git diff\b/, 'Reviewing code changes', 'Reviewed code changes'],
  [/^git (log|show|blame)\b/, 'Inspecting commit history', 'Inspected commit history'],
  [/^git (branch|worktree|rev-parse)\b/, 'Checking Git context', 'Checked Git context'],
  [/^git add\b/, 'Staging changes', 'Ran Git staging'],
  [/^git commit\b/, 'Committing changes', 'Ran Git commit'],
  [/^gh pr\b/, 'Working with pull requests', 'Ran a pull request command', 'GitHub'],
  [/^(?:playwright test|cypress run|test:browser)\b/, 'Running browser tests', 'Ran browser tests'],
  [/^test:e2e\b/, 'Running end-to-end tests', 'Ran end-to-end tests'],
  [/^node --test\b/, 'Running tests', 'Ran tests', 'Node.js'],
  [/^(?:pytest|python3? -m pytest)\b/, 'Running tests', 'Ran tests', 'pytest'],
  [/^test(?:\s|$)/, 'Checking a shell condition', 'Checked a shell condition'],
  [/^(?:jest|vitest|go test|cargo test|php artisan test|phpunit)\b/, 'Running tests', 'Ran tests'],
  [/^(?:tsc|typecheck|type-check)\b/, 'Checking types', 'Checked types'],
  [/^(?:lint|eslint|ruff)\b/, 'Linting code', 'Ran the linter'],
  [/^prettier --check\b/, 'Checking formatting', 'Checked formatting', 'Prettier'],
  [/^(?:format|prettier .*--write)\b/, 'Formatting files', 'Ran the formatter'],
  [
    /^(?:build|cargo build|go build|next build|vite build)\b/,
    'Building the project',
    'Ran a project build',
  ],
  [
    /^(?:install|ci|pip3? install|composer install)\b/,
    'Installing dependencies',
    'Ran dependency installation',
  ],
  [/^(?:rg --files|ls|find|tree)\b/, 'Listing files', 'Listed files'],
  [/^(?:rg|grep|ag)\b/, 'Searching code', 'Searched code'],
  [/^cp\b/, 'Copying files', 'Copied files'],
  [/^mkdir\b/, 'Creating directories', 'Created directories'],
  [/^(?:which|command -v)\b/, 'Checking installed tools', 'Checked installed tools'],
  [/^sed -i/, 'Editing files', 'Edited files'],
  [/^(?:cat|head|tail|less|sed -n|wc)\b/, 'Reading files', 'Read files'],
  [/^node (?:-v|--version)\b/, 'Checking the Node.js version', 'Checked the Node.js version'],
  [/^node --check\b/, 'Checking JavaScript syntax', 'Checked JavaScript syntax', 'Node.js'],
  [/^curl\b/, 'Sending an HTTP request', 'Sent an HTTP request'],
  [/^sqlite3\b/, 'Running a database query', 'Ran a database query', 'SQLite'],
]
const toolNames = new Map(
  Object.entries({
    playwright: 'Playwright',
    cypress: 'Cypress',
    rg: 'ripgrep',
    grep: 'grep',
    eslint: 'ESLint',
    tsc: 'TypeScript',
    jest: 'Jest',
    vitest: 'Vitest',
    curl: 'curl',
    git: 'Git',
    phpunit: 'PHPUnit',
    go: 'Go',
    cargo: 'Cargo',
    prettier: 'Prettier',
  }),
)
const files = new Set([
  'README.md',
  'AGENTS.md',
  'SKILL.md',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'index.html',
  'index.js',
  'index.ts',
  'app.js',
  'App.tsx',
  'styles.css',
  'office.css',
  'office.js',
  'server.mjs',
  'labels.mjs',
  'status.mjs',
  'status.test.mjs',
])
const languages = new Map(
  Object.entries({
    js: 'JavaScript',
    jsx: 'JavaScript',
    mjs: 'JavaScript',
    cjs: 'JavaScript',
    ts: 'TypeScript',
    tsx: 'TypeScript',
    py: 'Python',
    php: 'PHP',
    rs: 'Rust',
    go: 'Go',
    swift: 'Swift',
    vue: 'Vue',
    css: 'CSS',
    scss: 'Sass',
    md: 'Markdown',
    sql: 'SQL',
    json: 'JSON',
    yml: 'YAML',
    yaml: 'YAML',
  }),
)
function fileTarget(path) {
  if (typeof path !== 'string') return
  const name = path.split('/').at(-1)
  if (files.has(name)) return name
  const language = languages.get(name.split('.').at(-1))
  if (language && name.includes('.'))
    return 'a ' + language + (/\.(test|spec)\./.test(name) ? ' test file' : ' file')
}
export function fileAction(item, done) {
  if (!item.total) return
  const verb = { add: ['Creating', 'Created'], delete: ['Deleting', 'Deleted'] }
  const verbs =
    item.total === 1 && Object.hasOwn(verb, item.kind) ? verb[item.kind] : ['Editing', 'Edited']
  const target = item.total > 1 ? item.total + ' files' : (fileTarget(item.path) ?? 'a file')
  return verbs[+done] + ' ' + target
}

function program(text) {
  if (typeof text !== 'string') return ''
  return text
    .trim()
    .replace(/^(?:\/(?:usr\/)?bin\/)?(?:ba|z)?sh -l?c ['"]?/, '')
    .replace(/^(?:(?:cd [\w./~-]+|set -[a-z]+|pwd)[ \t]*(?:&&|;|\n)\s*)+/, '')
    .replace(/^(?:\w+=[\w./:-]+\s+)+/, '')
    .replace(/^[\w./-]+\//, '')
    .replace(/^git -C (?:[\w./~-]+|"\$\w+") /, 'git ')
}
const runners = /^(npm|yarn|pnpm|bun|npx)\s+(?:(?:run|exec)\s+)?/
function command(item, done) {
  const text = program(item.command)
  const write = text.match(/^cat\s*(>>?)\s*['"]?([\w./-]+)/)
  if (write) {
    const verb = write[1] === '>>' ? ['Appending to', 'Appended to'] : ['Writing', 'Wrote']
    return [verb[+done] + ' ' + (fileTarget(write[2]) ?? 'a file')]
  }
  if (/^cat\s*</.test(text)) return []
  const path = text.match(/^(?:cat|head|tail|less)\s+['"]?([\w./-]+)/)?.[1]
  const target = fileTarget(item.action === 'read' ? (item.path ?? path) : path)
  if (target) return [(done ? 'Read ' : 'Reading ') + target]
  const runner = text.match(runners)?.[1]
  const body = text.replace(runners, '')
  if (runner && /^test(?:\s|$|['"])/.test(body))
    return [done ? 'Ran tests' : 'Running tests', runner]
  const match = commands.find(([pattern]) => pattern.test(body))
  if (match)
    return [match[done ? 2 : 1], match[3] ?? toolNames.get(body.split(/\s/, 1)[0]) ?? runner]
  return []
}
export function commandEvent(item, done, fallback) {
  const [label = fallback, tool] = command(item, done)
  if (!label) return null
  const event = { label }
  if (tool) event.tool = tool
  if (done && Number.isSafeInteger(item.duration) && item.duration >= 0 && item.duration < 86400000)
    event.durationMs = item.duration
  if (done && Number.isInteger(item.code) && item.code >= 0 && item.code <= 255)
    event.exitCode = item.code
  return event
}
