import { useState } from 'react'
import type { ReactElement } from 'react'

import { commandLine, splitCommand } from '../shell'

/**
 * What a call was given, opened.
 *
 * A shell call reads by its commands: the description the agent gave it as a title, then one row
 * per command in the order they ran, each with what joined it to the one before. The JSON it was
 * stored as is one press away, since that is the record and the rows are a reading of it. Any
 * other call has nothing to cut, so it shows its input as it always has.
 */
export function CallInput({ input }: { input: unknown }): ReactElement {
  const line = commandLine(input)
  const [view, setView] = useState<'commands' | 'input'>('commands')
  const raw = JSON.stringify(input, null, 2)
  const json = <pre>{raw === undefined ? '(no input recorded)' : raw}</pre>
  if (line === null) return json

  const parts = splitCommand(line)
  const description = (input as Record<string, unknown>).description
  return (
    <div className="call-input">
      <div className="call-input-bar">
        {typeof description === 'string' && description.trim() !== '' ? (
          <strong className="call-input-title">{description}</strong>
        ) : (
          <span className="muted">
            {parts.length} {parts.length === 1 ? 'command' : 'commands'}
          </span>
        )}
        <span style={{ flex: 1 }} />
        <div className="toggle" role="group" aria-label="Show this call as">
          <button type="button" aria-pressed={view === 'commands'} onClick={() => setView('commands')}>
            commands
          </button>
          <button type="button" aria-pressed={view === 'input'} onClick={() => setView('input')}>
            input
          </button>
        </div>
      </div>
      {view === 'input' ? (
        json
      ) : (
        <ol className="call-commands" aria-label="Commands">
          {parts.map((part, at) => (
            <li key={at}>
              <span className="muted mono call-joiner" title={JOINER_MEANING[part.joiner ?? '']}>
                {part.joiner ?? ''}
              </span>
              <code>{part.text}</code>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

const JOINER_MEANING: Record<string, string> = {
  ';': 'runs after the command before it',
  '&&': 'runs only if the command before it succeeded',
  '||': 'runs only if the command before it failed',
  '|': 'reads the output of the command before it',
  '&': 'runs alongside the command before it, which went to the background',
}
