import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'

import { CallInput } from '../src/components/CallInput'
import { commandLine, hidesErrors, splitCommand, statements, statusLine } from '../src/shell'

/** A shell call opened in the inspector: its commands one per row, and its input one press away. */

const parts = (line: string): string[] => splitCommand(line).map((p) => `${p.joiner ?? ''} ${p.text}`.trim())

test('a command line is cut where the shell would cut it, keeping what joins each part', () => {
  expect(parts("cd /w/run_5; Q=../run_5.flowz-data/q; git show --stat HEAD | head -80; $Q flows --filter='a b'")).toEqual([
    'cd /w/run_5',
    '; Q=../run_5.flowz-data/q',
    '; git show --stat HEAD',
    '| head -80',
    "; $Q flows --filter='a b'",
  ])
  expect(parts('npm run build && npm test || echo failed & wait')).toEqual([
    'npm run build',
    '&& npm test',
    '|| echo failed',
    '& wait',
  ])
  // A line break is a `;`, blank lines are nothing, and one before `&&` does not hide it.
  expect(parts('Q=/a/q\n\n$Q flows;\n')).toEqual(['Q=/a/q', '; $Q flows'])
  expect(parts('make build \\\n  --quiet\n&& make test')).toEqual(['make build \\\n  --quiet', '&& make test'])
})

test('nothing inside quotes, a substitution, a redirect or a heredoc is cut', () => {
  expect(parts(`grep -n "a;b|c" src && echo 'x && y'`)).toEqual([`grep -n "a;b|c" src`, `&& echo 'x && y'`])
  expect(parts('echo "$(cat VERSION | head -1)"; ls')).toEqual(['echo "$(cat VERSION | head -1)"', '; ls'])
  expect(parts('node build.js > out.log 2>&1; tail out.log')).toEqual(['node build.js > out.log 2>&1', '; tail out.log'])
  expect(parts("python3 - <<'EOF'\nimport os; print(1)\nEOF")).toEqual(["python3 - <<'EOF'\nimport os; print(1)\nEOF"])
})

test('a line ends at a `;`, which stays on it, and a pipe or `&&` keeps its commands on one line', () => {
  const lines = (line: string): string[] => statements(splitCommand(line))
  expect(
    lines(
      "Q=/w/run_2.flowz-data/q; git show --stat HEAD | head -120; grep -rnlE \"draftOf|editDraft\" --include=*.ts . | head -150; $Q flows --filter='draft owner'",
    ),
  ).toEqual([
    'Q=/w/run_2.flowz-data/q ;',
    'git show --stat HEAD | head -120 ;',
    'grep -rnlE "draftOf|editDraft" --include=*.ts . | head -150 ;',
    "$Q flows --filter='draft owner'",
  ])
  expect(lines('npm run build && npm test || echo failed & wait')).toEqual(['npm run build && npm test || echo failed & wait'])
  // A line break is a `;`, and a trailing one ends nothing.
  expect(lines('cd /w\n\nmake;\n')).toEqual(['cd /w ;', 'make'])
})

test('a shell call is read from command, cmd, or the script inside an argv', () => {
  expect(commandLine({ command: 'ls; pwd' })).toBe('ls; pwd')
  expect(commandLine({ cmd: ['bash', '-lc', 'ls && pwd'] })).toBe('ls && pwd')
  expect(commandLine({ cmd: ['git', 'status'] })).toBe('git status')
  expect(commandLine({ file_path: 'src/a.ts' })).toBeNull()
  expect(commandLine({ command: '  ' })).toBeNull()
})

test('a shell call opens as its description and a row per command, and shows its input on request', async () => {
  const user = userEvent.setup()
  render(
    <CallInput
      input={{ description: 'Read the flows for the draft feature', command: 'cd /w; $Q flows --filter=draft | head -40' }}
    />,
  )
  expect(screen.getByText('Read the flows for the draft feature')).toBeTruthy()
  const rows = within(screen.getByRole('list', { name: 'Commands' })).getAllByRole('listitem')
  expect(rows.map((row) => row.textContent)).toEqual(['cd /w ;', '$Q flows --filter=draft | head -40'])

  await user.click(screen.getByRole('button', { name: 'input' }))
  expect(screen.queryByRole('list', { name: 'Commands' })).toBeNull()
  expect(document.querySelector('pre')?.textContent).toContain('"command": "cd /w; $Q flows --filter=draft | head -40"')

  await user.click(screen.getByRole('button', { name: 'commands' }))
  expect(screen.getByRole('list', { name: 'Commands' })).toBeTruthy()
})

test('a shell call with no description is titled by how many commands it ran', () => {
  render(<CallInput input={{ command: 'ls' }} />)
  expect(screen.getByText('1 command')).toBeTruthy()
})

test('a call that is not a shell call shows its input as it always has, with no switch', () => {
  render(<CallInput input={{ file_path: 'src/cli.ts' }} />)
  expect(screen.queryByRole('group', { name: 'Show this call as' })).toBeNull()
  expect(document.querySelector('pre')?.textContent).toContain('"file_path": "src/cli.ts"')
})

// --- which line a failed call's exit status came from ---------------------------------------------

const pinned = (line: string): number | null => statusLine(splitCommand(line))

test('the exit status is pinned to the last line, since a shell reports the last list it ran', () => {
  expect(pinned('git tag | head -5; which -a probez; npm view probez version 2>/dev/null')).toBe(2)
  // `b && c` is one line, so the pin is right whichever of the two failed.
  expect(pinned('a ; b && c')).toBe(1)
  // Line breaks are `;` too, and a substitution's parentheses are not a subshell.
  expect(pinned('ls -l $(which probez)\ngit status')).toBe(1)
  expect(pinned('echo "${HOME}" ; echo "(not a subshell)"')).toBe(1)
})

test('nothing is pinned where there is one line, or where the last line need not decide the status', () => {
  expect(pinned('make && make test')).toBeNull()
  expect(pinned('for f in *; do wc -l $f; done')).toBeNull()
  expect(pinned('if test -f x; then cat x; fi')).toBeNull()
  expect(pinned('(cd web; npm test); echo done')).toBeNull()
  expect(pinned('{ a; b; } > out; tail out')).toBeNull()
  expect(pinned('set -euo pipefail; a; b')).toBeNull()
  expect(pinned('a || exit 3; b')).toBeNull()
  // `set` without -e, and a keyword only as an argument, change nothing.
  expect(pinned('set -x; a; b')).toBe(2)
  expect(pinned('echo done; git status')).toBe(1)
})

test('a line that sends stderr to /dev/null is told apart from one that only quotes it', () => {
  expect(hidesErrors('npm view probez version 2>/dev/null')).toBe(true)
  expect(hidesErrors('make &> /dev/null')).toBe(true)
  expect(hidesErrors('make >/dev/null 2>&1')).toBe(true)
  expect(hidesErrors('make 2>>/dev/null')).toBe(true)
  expect(hidesErrors('make > /dev/null')).toBe(false)
  expect(hidesErrors('make 2>&1 | tee log')).toBe(false)
  expect(hidesErrors('echo "2>/dev/null"')).toBe(false)
})

test('a failed call marks the line its status came from, and any line that hid its errors', () => {
  render(
    <CallInput
      exited
      input={{ command: 'grep -n version package.json | head -3; which -a probez; npm view probez version 2>/dev/null' }}
    />,
  )
  const rows = within(screen.getByRole('list', { name: 'Commands' })).getAllByRole('listitem')
  expect(rows.map((row) => within(row).queryByText('exit status from here') !== null)).toEqual([false, false, true])
  expect(rows.map((row) => within(row).queryByText('stderr hidden') !== null)).toEqual([false, false, true])
})

test('a call that did not fail points at no line, though a hidden stderr is still said', () => {
  render(<CallInput input={{ command: 'ls; npm view probez version 2>/dev/null' }} />)
  expect(screen.queryByText('exit status from here')).toBeNull()
  expect(screen.getByText('stderr hidden')).toBeTruthy()
})
