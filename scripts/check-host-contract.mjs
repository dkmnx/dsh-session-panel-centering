import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const VERSION_RE = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z]+(?:\.[0-9A-Za-z]+)*))?$/

export function parseVersion(version) {
  const match = VERSION_RE.exec(version.trim())
  if (!match) throw new Error(`invalid version: ${version}`)
  const pre = match[4] ? match[4].split('.') : null
  const identifiers = [match[1], match[2], match[3], ...(pre ?? [])]
  const hasLeadingZero = identifiers.some(
    (id) => /^\d+$/.test(id) && id.length > 1 && id.startsWith('0'),
  )
  if (hasLeadingZero) throw new Error(`invalid version: ${version}`)
  return {
    core: [Number(match[1]), Number(match[2]), Number(match[3])],
    pre,
  }
}

function compareIdentifiers(a, b) {
  const aNumeric = /^\d+$/.test(a)
  const bNumeric = /^\d+$/.test(b)
  if (aNumeric && bNumeric) return Number(a) - Number(b)
  if (aNumeric) return -1
  if (bNumeric) return 1
  return a < b ? -1 : a > b ? 1 : 0
}

export function compareVersions(a, b) {
  const va = parseVersion(a)
  const vb = parseVersion(b)
  for (let i = 0; i < 3; i += 1) {
    if (va.core[i] !== vb.core[i]) return va.core[i] - vb.core[i]
  }
  if (!va.pre && !vb.pre) return 0
  if (!va.pre) return 1
  if (!vb.pre) return -1
  const length = Math.max(va.pre.length, vb.pre.length)
  for (let i = 0; i < length; i += 1) {
    if (i >= va.pre.length) return -1
    if (i >= vb.pre.length) return 1
    const result = compareIdentifiers(va.pre[i], vb.pre[i])
    if (result !== 0) return result
  }
  return 0
}

function caretUpperBound(base) {
  const { core } = parseVersion(base)
  if (core[0] > 0) return `${core[0] + 1}.0.0-0`
  if (core[1] > 0) return `0.${core[1] + 1}.0-0`
  return `0.0.${core[2] + 1}-0`
}

export function satisfiesRange(version, range) {
  return range
    .split('||')
    .map((part) => part.trim())
    .some((alternative) => {
      if (!alternative.startsWith('^')) {
        throw new Error(`unsupported range alternative: ${alternative}`)
      }
      const base = alternative.slice(1)
      return (
        compareVersions(version, base) >= 0 &&
        compareVersions(version, caretUpperBound(base)) < 0
      )
    })
}

const TOKENS = [
  [
    'packages/client/ui-conversation/src/client/contract/slots.ts',
    `'conversation.composer.dock': { kind: 'list'`,
  ],
  [
    'packages/client/ui-conversation/src/client/skeleton/InputBar.tsx',
    `renderSlot('conversation.composer.dock'`,
  ],
  [
    'packages/client/ui-conversation/src/client/skeleton/ConversationRoot.module.css',
    '@property --dsh-chat-end-reserve {',
  ],
  [
    'packages/client/ui-conversation/src/client/skeleton/ConversationRoot.module.css',
    '@property --dsh-chat-end-reserve-max {',
  ],
  [
    'packages/client/ui-conversation/src/client/skeleton/ConversationRoot.module.css',
    '--dsh-chat-end-reserve-max: calc(',
  ],
  [
    'packages/client/ui-conversation/src/client/skeleton/ConversationRoot.module.css',
    '--dsh-chat-end-reserve-max: 0px;',
  ],
  [
    'packages/client/ui-conversation/src/client/skeleton/ConversationRoot.module.css',
    '@property --dsh-chat-end-inset {',
  ],
  [
    'packages/client/ui-conversation/src/client/skeleton/ConversationRoot.module.css',
    'padding-inline-end: var(--dsh-chat-end-inset)',
  ],
  [
    'packages/client/ui-session-panel/src/client/SessionPanel.module.css',
    '--dsh-chat-end-reserve:',
  ],
  [
    'packages/client/ui-session-panel/src/client/SessionPanel.module.css',
    ':global([data-conversation-content]):has(.dockProbe[data-session-panel-reserve])',
  ],
  ['packages/client/modules/src/index.ts', 'window.__ModuleLoader__'],
]

export function checkTree(tree, range) {
  const failures = []
  let version

  const manifestPath = join(
    tree,
    'packages/client/ui-conversation/package.json',
  )
  if (!existsSync(manifestPath)) {
    failures.push(
      `missing file: packages/client/ui-conversation/package.json`,
    )
  } else {
    try {
      version = JSON.parse(readFileSync(manifestPath, 'utf8')).version
    } catch (error) {
      failures.push(
        `unreadable manifest packages/client/ui-conversation/package.json: ${error.message}`,
      )
    }
    if (typeof version !== 'string') {
      failures.push(
        'missing version in packages/client/ui-conversation/package.json',
      )
      version = undefined
    }
    if (version !== undefined) {
      try {
        if (!satisfiesRange(version, range)) {
          failures.push(
            `engines.dsh "${range}" does not accept DSH ${version}`,
          )
        }
      } catch (error) {
        failures.push(error.message)
      }
    }
  }

  const missingFiles = new Set()
  for (const [relative, token] of TOKENS) {
    const path = join(tree, relative)
    if (!existsSync(path)) {
      if (!missingFiles.has(relative)) {
        missingFiles.add(relative)
        failures.push(`missing file: ${relative}`)
      }
      continue
    }
    let content
    try {
      content = readFileSync(path, 'utf8')
    } catch (error) {
      failures.push(`unreadable file: ${relative}: ${error.message}`)
      continue
    }
    if (!content.includes(token)) {
      failures.push(`missing token in ${relative}: ${token}`)
    }
  }

  return { version, failures }
}

function main() {
  const treeArg = process.argv[2]
  if (!treeArg) {
    console.error(
      'usage: node scripts/check-host-contract.mjs <deepseek-harness-tree>',
    )
    process.exit(2)
  }
  let packageJson
  try {
    packageJson = JSON.parse(
      readFileSync(
        join(dirname(fileURLToPath(import.meta.url)), '..', 'package.json'),
        'utf8',
      ),
    )
  } catch (error) {
    console.error(`cannot read package.json: ${error.message}`)
    process.exit(1)
  }
  const range = packageJson.engines.dsh
  const { version, failures } = checkTree(resolve(treeArg), range)
  if (failures.length > 0) {
    console.error(
      `host contract failed for DSH ${version ?? 'unknown'}:\n${failures.map((failure) => `- ${failure}`).join('\n')}`,
    )
    process.exit(1)
  }
  console.log(
    `host contract ok for DSH ${version}: engines.dsh "${range}" accepts it and all host tokens are present`,
  )
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main()
}
