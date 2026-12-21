/**
 * Hook answers: text a Claude Code hook added to what the model read.
 *
 * A hook that returns `additionalContext` puts it into the conversation, where the model reads it
 * beside the prompt or the tool result it was about and keeps reading it on every turn after. The
 * transcript records each one as its own row, apart from any message, which is why it was invisible
 * here until it was read for its own sake. See `HookAnswer` in `types.ts`.
 */

import type { HookAnswer, Round } from './types.js'

/** Hook events that answer a prompt rather than a tool call. They belong with what was asked. */
const PROMPT_EVENTS: ReadonlySet<string> = new Set(['SessionStart', 'UserPromptSubmit'])

/** Events whose answer is about one tool call, named by its id. */
const TOOL_EVENTS: ReadonlySet<string> = new Set(['PreToolUse', 'PostToolUse'])

/** Whether an answer belongs with what the task was asked, rather than with a tool call. */
export function isPromptHook(hook: HookAnswer): boolean {
  return PROMPT_EVENTS.has(hook.event)
}

/**
 * The answer one transcript row carries, or null when the row is not one.
 *
 * The row is `{type: "attachment", attachment: {type: "hook_additional_context", hookEvent,
 * hookName, toolUseID, content: [...]}}`. Every one of them carries a `toolUseID`, but only the tool
 * events' is a call id: a `SessionStart` answer's is the word `SessionStart`, and a
 * `UserPromptSubmit` one's is an id of the hook's own. So it is kept only where it names a call.
 */
export function readHook(record: Record<string, unknown>, ts: string | null): HookAnswer | null {
  if (record.type !== 'attachment') return null
  const raw = record.attachment
  if (!raw || typeof raw !== 'object') return null
  const attachment = raw as Record<string, unknown>
  if (attachment.type !== 'hook_additional_context') return null
  const event = typeof attachment.hookEvent === 'string' && attachment.hookEvent !== '' ? attachment.hookEvent : null
  if (event === null) return null
  const content = attachment.content
  const parts = Array.isArray(content) ? content : [content]
  const text = parts.filter((part): part is string => typeof part === 'string').join('\n')
  if (text === '') return null
  const id = attachment.toolUseID
  return {
    event,
    name: typeof attachment.hookName === 'string' && attachment.hookName !== '' ? attachment.hookName : null,
    tool_call_id: TOOL_EVENTS.has(event) && typeof id === 'string' && id !== '' ? id : null,
    chars: text.length,
    text,
    ts,
  }
}

/**
 * Why a `SessionStart` hook is running, read off the row that records the run.
 *
 * Each run of a hook is a `hook_success` row named `SessionStart:startup`, `:resume`, `:clear` or
 * `:compact`, and the answer it produced follows it a few rows on. The answer's own row is named
 * plain `SessionStart`, so the run is the only place the reason is written down. Null for any
 * other row.
 */
export function readSessionStartTrigger(record: Record<string, unknown>): string | null {
  if (record.type !== 'attachment') return null
  const raw = record.attachment
  if (!raw || typeof raw !== 'object') return null
  const attachment = raw as Record<string, unknown>
  if (attachment.type !== 'hook_success' || attachment.hookEvent !== 'SessionStart') return null
  const name = attachment.hookName
  if (typeof name !== 'string') return null
  const match = /^SessionStart:(\w+)$/.exec(name)
  return match === null ? null : match[1]!
}

/**
 * A call a hook refused, read from the result the refusal became.
 *
 * Claude Code writes `PreToolUse:Write hook error: [<command>]: <message>` as the call's result, so
 * the model reads the hook's message where it expected output. That is the hook answering, and it
 * is recorded as an answer about the call, marked `blocked`. Null for any other result.
 */
export function readHookBlock(
  body: string,
  callId: string,
  ts: string | null,
): HookAnswer | null {
  const text = body.trim().replace(/^<tool_use_error>([\s\S]*)<\/tool_use_error>$/, '$1').trim()
  const match = /^((PreToolUse|PostToolUse)(?::[^\s]+)?) hook (?:blocking )?error/.exec(text)
  if (match === null) return null
  return { event: match[2]!, name: match[1]!, tool_call_id: callId, chars: text.length, text, ts, blocked: true }
}

/** Why a `SessionStart` hook ran, in words: `after compaction`, or null when nothing says. */
export function hookTriggerWords(hook: HookAnswer, compacted: boolean): string | null {
  if (hook.event !== 'SessionStart') return null
  const trigger = hook.trigger ?? (compacted ? 'compact' : null)
  return trigger === null ? null : (TRIGGER_WORDS[trigger] ?? trigger)
}

const TRIGGER_WORDS: Record<string, string> = {
  startup: 'at startup',
  resume: 'on resume',
  clear: 'after /clear',
  compact: 'after compaction',
}

/**
 * Every tool-call answer in a session, by the call it is about.
 *
 * An answer about a call arrives with that call's result, so it is input to the round after the one
 * that made the call. Showing it beside the call means reading it out of whichever round got it.
 */
export function hooksByCall(rounds: readonly Round[]): Map<string, HookAnswer[]> {
  const out = new Map<string, HookAnswer[]>()
  for (const round of rounds) {
    for (const hook of round.hooks ?? []) {
      if (hook.tool_call_id === null) continue
      const list = out.get(hook.tool_call_id)
      if (list === undefined) out.set(hook.tool_call_id, [hook])
      else list.push(hook)
    }
  }
  return out
}
