import { useState } from 'react'
import type { ReactElement } from 'react'

import { commandLine, splitCommand, statements } from '../shell'

/**
 * What a call was given, opened.
 *
 * A shell call reads by its commands: the description the agent gave it as a title, then one row
 * per line, cut where a `;` ends one and keeping it at the end, as the agent would have typed it. The JSON it was
 * stored as is one press away, since that is the record and the rows are a reading of it. Any
 * other call has nothing to cut, so it shows its input as it always has.
 */
export function CallInput({ input }: { input: unknown }): ReactElement {
  const line = commandLine(input)
  const [view, setView] = useState<'commands' | 'input'>('commands')
  const raw = JSON.stringify(input, null, 2)
  const json = <pre>{raw === undefined ? '(no input recorded)' : raw}</pre>
  if (line === null) return json

  const lines = statements(splitCommand(line))
  const description = (input as Record<string, unknown>).description
  return (
    <div className="call-input">
      <div className="call-input-bar">
        {typeof description === 'string' && description.trim() !== '' ? (
          <strong className="call-input-title">{description}</strong>
        ) : (
          <span className="muted">
            {lines.length} {lines.length === 1 ? 'command' : 'commands'}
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
          {lines.map((text, at) => (
            <li key={at}>
              <code>{text}</code>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
