import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

const root = resolve('D:/projects/A30-antifraud-agent/miniapp')
const distDir = join(root, '.dist', 'miniapp')

const copyTargets = [
  'app.js',
  'src',
  'shared',
]

const compiledRoots = [
  join(root, '.dist', 'miniapp'),
  join(root, '.dist'),
]

const resolveSourcePath = (target) => {
  for (const compiledRoot of compiledRoots) {
    const candidate = join(compiledRoot, target)
    if (existsSync(candidate)) {
      return candidate
    }
  }

  return null
}

if (!existsSync(distDir)) {
  throw new Error('Missing .dist output. Run TypeScript build first.')
}

const removeCompiledJs = (directory) => {
  if (!existsSync(directory)) {
    return
  }

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const target = join(directory, entry.name)

    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.dist') {
        continue
      }
      removeCompiledJs(target)
      continue
    }

    if (entry.name.endsWith('.js')) {
      rmSync(target)
    }
  }
}

const normalizeSlashes = (value) => value.split(String.fromCharCode(92)).join('/')

const rewriteSharedRequires = (directory) => {
  if (!existsSync(directory)) {
    return
  }

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const target = join(directory, entry.name)

    if (entry.isDirectory()) {
      rewriteSharedRequires(target)
      continue
    }

    if (!entry.name.endsWith('.js')) {
      continue
    }

    const content = readFileSync(target, 'utf8')
    const rewritten = content.replaceAll(
      /require\(["']shared\/(.+?)["']\)/g,
      (_, sharedPath) => `require("${normalizeSlashes(relative(dirname(target), join(root, 'shared', sharedPath)))}")`,
    )

    if (rewritten !== content) {
      writeFileSync(target, rewritten)
    }
  }
}

removeCompiledJs(root)

for (const target of copyTargets) {
  const sourcePath = resolveSourcePath(target)
  if (!sourcePath) {
    continue
  }

  const destinationPath = join(root, target)
  mkdirSync(dirname(destinationPath), { recursive: true })
  cpSync(sourcePath, destinationPath, { recursive: true, force: true })
}

rewriteSharedRequires(join(root, 'src'))

const sharedDist = join(root, '.dist', 'shared')
const sharedRoot = join(root, 'shared')

if (existsSync(sharedDist)) {
  cpSync(sharedDist, sharedRoot, { recursive: true, force: true })
}
