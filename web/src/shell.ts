/**
 * A shell call's command line, cut into the commands it runs, for reading.
 *
 * Agents chain a whole investigation into one call — `cd x; Q=…; git show | head; $Q flows …` —
 * and as one JSON string that is a wall. This cuts it where the shell would and keeps what joins
 * each part to the one before, so a row per command reads the way the call ran.
 *
 * It is not `segments` in `src/bash.ts`, though it follows the same quoting rules. That one serves
 * counting, so it drops what it does not count: the separators, a command substitution's body
 * (kept, but never split), and everything from a heredoc on. A view has to show every character it
 * was given. So nothing here is dropped but the whitespace around a part, and a heredoc stays with
 * the command that reads it, through to the end of the line.
 */

/** What links a part to the one before it. Newlines are `;`, which is what they mean to a shell. */
export type Joiner = ';' | '&&' | '||' | '|' | '&'

export interface CommandPart {
  /** `null` for the first part. */
  joiner: Joiner | null
  text: string
}

export function splitCommand(source: string): CommandPart[] {
  const out: CommandPart[] = []
  let start = 0
  let joiner: Joiner | null = null
  let quote: string | null = null
  let depth = 0

  const cut = (end: number, next: Joiner): void => {
    const text = source.slice(start, end).trim()
    if (text !== '') {
      out.push({ joiner, text })
      joiner = next
      return
    }
    // Nothing ran here: a trailing `;`, a blank line, or a line break before `&&`. The part after
    // it is joined by whatever says the most, so `a\n&& b` is still `&&`, never a bare `;`.
    if (out.length > 0 && next !== ';') joiner = next
  }

  for (let i = 0; i < source.length; i++) {
    const ch = source[i]!
    if (quote !== null) {
      if (ch === '\\' && quote !== "'") i += 1
      else if (ch === quote) quote = null
      continue
    }
    if (ch === '\\') {
      i += 1
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch
      continue
    }
    if (ch === '$' && source[i + 1] === '(') {
      depth += 1
      i += 1
      continue
    }
    if (depth > 0) {
      if (ch === '(') depth += 1
      else if (ch === ')') depth -= 1
      continue
    }
    // A heredoc's body is data to the command before it, line breaks and all.
    if (ch === '<' && source[i + 1] === '<') break
    // `2>&1` and `&>` redirect; they do not end a command.
    if (ch === '&' && (source[i - 1] === '>' || source[i + 1] === '>')) continue
    if (ch === '\n' || ch === ';') {
      cut(i, ';')
      start = i + 1
    } else if (ch === '|' || ch === '&') {
      const doubled = source[i + 1] === ch
      cut(i, doubled ? (ch === '|' ? '||' : '&&') : (ch as Joiner))
      if (doubled) i += 1
      start = i + 1
    }
  }
  const rest = source.slice(start).trim()
  if (rest !== '') out.push({ joiner, text: rest })
  return out
}

/**
 * The parts as lines, the way a person would write them out: a line ends at a `;`, which stays on
 * it, and a pipe, `&&`, `||` or `&` keeps its commands together on one line. A pipeline is one
 * thing being done, and `cd x && make` one step; cut at every joiner, `| head -120` reads as a
 * command of its own when it is only a limit on the one before.
 */
export function statements(parts: CommandPart[]): string[] {
  const lines: string[] = []
  for (const part of parts) {
    if (lines.length === 0 || part.joiner === ';') {
      if (lines.length > 0) lines[lines.length - 1] += ' ;'
      lines.push(part.text)
    } else {
      lines[lines.length - 1] += ` ${part.joiner} ${part.text}`
    }
  }
  return lines
}

/**
 * The command line a call carries, when it is a shell call: `command` or `cmd` as a string, or the
 * script inside an argv such as `["bash", "-lc", "…"]`. Anything else is not read as one.
 */
export function commandLine(input: unknown): string | null {
  if (input === null || typeof input !== 'object') return null
  const fields = input as Record<string, unknown>
  const value = fields.command ?? fields.cmd
  if (typeof value === 'string') return value.trim() === '' ? null : value
  if (Array.isArray(value) && value.every((part) => typeof part === 'string')) {
    const argv = value as string[]
    const flag = argv.findIndex((part) => /^-\w*c$/.test(part))
    if (flag >= 0 && flag === argv.length - 2) return argv[argv.length - 1]!
    return argv.length === 0 ? null : argv.join(' ')
  }
  return null
}

/** A part with its quoted text, `$(…)`, `${…}` and backticks taken out: what is left is syntax. */
function bare(text: string): string {
  return text
    .replace(/'[^']*'|"(?:\\.|[^"\\])*"|`[^`]*`/g, '')
    .replace(/\$\([^()]*\)|\$\{[^}]*\}/g, '')
}

/**
 * Words that, opening a command, put the line outside the rule `statusLine` relies on: the parts of
 * a compound command, whose `;`s are not top-level, and `exit` or `return`, which end the list
 * before its last line.
 */
const COMPOUND = new Set(['if', 'then', 'elif', 'else', 'fi', 'for', 'select', 'while', 'until', 'do', 'done', 'case', 'esac', 'function', 'exit', 'return'])

/**
 * Which of `statements(parts)` a failed call's exit status came from, read off the command line.
 *
 * Lines are cut only at a top-level `;`, and a shell reports the status of the last list it ran, so
 * the status is the last line's, whatever ran before it — `a ; b && c` failed in `b && c`, whichever
 * of the two it was. It says nothing about the lines above, which may have failed as well. Null
 * where there is nothing to point at (one line) and where the rule does not hold: a compound
 * command, a subshell or group, `exit`, or `set -e`, which stops at the first failure instead.
 */
export function statusLine(parts: CommandPart[]): number | null {
  const lines = statements(parts)
  if (lines.length < 2) return null
  for (const part of parts) {
    const text = bare(part.text)
    const first = /^\S+/.exec(text)?.[0] ?? ''
    if (COMPOUND.has(first) || /[(){}]/.test(text)) return null
    if (first === 'set' && /\s-\w*e/.test(text)) return null
  }
  return lines.length - 1
}

/** Whether a line sends its stderr to /dev/null, so a failure there leaves no message behind. */
export function hidesErrors(line: string): boolean {
  return /(?:2|&)>>?\s*\/dev\/null|>>?\s*\/dev\/null\s+2>&1/.test(bare(line))
}
