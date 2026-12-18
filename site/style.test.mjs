// STYLE.md's mechanical rules, checked over every reader-facing page. Run with `node --test` (see
// `npm run test:style`).
//
// People miss these, so a machine reads for them: a spaced em dash, a single unpaired one, and the
// stock phrases of the "Reaches to redirect" table. The rest of STYLE.md needs a reader.
//
// Prose only: fenced code, <pre>, <script> and <style> blocks, inline `code`, and template and HTML
// comments are skipped. The vocabulary files and the vendored client source are not prose and are
// out of scope.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join, relative } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

// The redirect table's words and windups. Each names what to match; the message names the word.
const BANNED = [
  /\bunlock(s|ed|ing)?\b/i,
  /\bleverag(e|es|ed|ing)\b/i,
  /\belevat(e|es|ed|ing)\b/i,
  /\bempower(s|ed|ing|ment)?\b/i,
  /\btransformative\b/i,
  /\bgame-changing\b/i,
  /\brevolutionary\b/i,
  /\bseamless(ly)?\b/i,
  /\bquietly\b/i,
  /\bload-bearing\b/i,
  /\brobust\b/i,
  /\bdo more than simply\b/i,
  /\bnot just\b[^.]*\bbut\b/i,
  /\bin today's landscape\b/i,
  /\bat the end of the day\b/i,
  /\bhere's the thing\b/i,
  /\bhere's what nobody tells you\b/i,
  /\bthe secret is\b/i,
  /\bwhether you're\b/i,
  /\bsimply put\b/i,
  /\bin other words\b/i,
  /\bdive into\b/i,
  /\blet's explore\b/i,
  /\bthat's what .+ means in practice\b/i,
]

/** The prose of a page, line by line (same line numbers), with code and comments blanked. */
export function proseLines(text) {
  const lines = text.split('\n')
  const out = []
  let fence = false
  let block = null // the closing tag of a skipped block we are inside
  for (const raw of lines) {
    let line = raw
    if (/^\s*(```|~~~)/.test(line)) {
      fence = !fence
      out.push('')
      continue
    }
    if (fence) {
      out.push('')
      continue
    }
    let kept = ''
    while (line.length) {
      if (block) {
        const end = line.indexOf(block)
        if (end === -1) {
          line = ''
          break
        }
        line = line.slice(end + block.length)
        block = null
        continue
      }
      const open = line.match(/<pre[\s>]|<script[\s>]|<style[\s>]|\{#|<!--/i)
      if (!open) {
        kept += line
        break
      }
      kept += line.slice(0, open.index)
      const tag = open[0].toLowerCase()
      block = tag === '{#' ? '#}' : tag === '<!--' ? '-->' : `</${tag.slice(1).trim().replace('>', '')}>`
      line = line.slice(open.index + open[0].length)
    }
    out.push(kept.replace(/`[^`]*`/g, '``'))
  }
  return out
}

/** Every STYLE.md mechanical fault in one page: `{ line, message }`, line numbers from 1. */
export function styleFaults(text) {
  const faults = []
  const lines = proseLines(text)
  lines.forEach((line, i) => {
    if (/\s—|—\s/.test(line)) faults.push({ line: i + 1, message: 'a spaced em dash; close it up (X—Y), as a pair' })
    for (const pattern of BANNED) {
      const m = line.match(pattern)
      if (m) faults.push({ line: i + 1, message: `"${m[0]}" (STYLE.md, Reaches to redirect): write the concrete thing` })
    }
  })
  // A closed-up em dash comes in pairs, within a paragraph. (A spaced one is reported above.)
  let dashes = []
  const endParagraph = () => {
    if (dashes.length % 2 === 1) {
      faults.push({ line: dashes[dashes.length - 1] + 1, message: 'a single em dash; use a pair, or a colon or comma' })
    }
    dashes = []
  }
  lines.forEach((line, i) => {
    if (!line.trim()) return endParagraph()
    for (const _ of line.matchAll(/(?<=\S)—(?=\S)/g)) dashes.push(i)
  })
  endParagraph()
  return faults.sort((a, b) => a.line - b.line)
}

async function walk(dir) {
  const found = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) found.push(...(await walk(path)))
    else if (/\.(md|njk)$/.test(entry.name)) found.push(path)
  }
  return found
}

async function pages() {
  return [
    ...(await walk(join(root, 'site'))),
    join(root, 'README.md'),
    join(root, 'examples/hydra-client/README.md'),
  ]
}

// ── The checker itself ──────────────────────────────────────────────────────────────────────────
test('style: a spaced em dash is a fault, named by line', () => {
  assert.deepEqual(
    styleFaults('A line.\nHydrAI — a vocabulary.').map((f) => f.line),
    [2],
  )
})

test('style: a single closed-up em dash is a fault; a pair is not', () => {
  assert.equal(styleFaults('A tool—stored by the server.').length, 1)
  assert.deepEqual(styleFaults('A tool—stored by the server—runs as it is.'), [])
})

test('style: a stock intensifier is a fault, named by word and line', () => {
  const faults = styleFaults('One.\nIt works seamlessly.\nIt will unlock value.')
  assert.deepEqual(faults.map((f) => f.line), [2, 3])
  assert.match(faults[0].message, /"seamlessly"/)
  assert.match(faults[1].message, /"unlock"/)
})

test('style: code and comments are not prose', () => {
  const page = [
    '```',
    'site/ — the site',
    '```',
    'Run `robust — code` here.',
    '{# a template note — not shown #}',
    '<pre><code>a — b',
    'robust</code></pre>',
    '<!-- leverage -->',
  ].join('\n')
  assert.deepEqual(styleFaults(page), [])
})

// ── Every reader-facing page ────────────────────────────────────────────────────────────────────
test('style: every page under site/ and both READMEs follow STYLE.md\'s mechanical rules', async () => {
  const report = []
  for (const path of await pages()) {
    for (const { line, message } of styleFaults(await readFile(path, 'utf8'))) {
      report.push(`${relative(root, path)}:${line}: ${message}`)
    }
  }
  assert.deepEqual(report, [], `\n${report.join('\n')}`)
})

// Review 2 of PR 6 at 084f973: the spec has `npm test` check STYLE.md's mechanical rules, but CI runs
// `test:vocab` and the client's suite, never `test:style` or the root `npm test`. A page with a spaced
// em dash passes the pull request's checks and merges, and the merge deploys it.
test('style: CI runs the style check on every pull request', async () => {
  const ci = await readFile(join(root, '.github/workflows/ci.yml'), 'utf8')
  const runs = [...ci.matchAll(/^\s*run:\s*(.+)$/gm)].map((m) => m[1].trim())
  assert.ok(
    runs.some((run) => /\bnpm run test:style\b/.test(run) || /^npm (run )?test$/.test(run)),
    `ci.yml never runs the style check; its steps run:\n${runs.join('\n')}`,
  )
})
