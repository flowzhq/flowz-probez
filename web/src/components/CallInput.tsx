import { useState } from 'react'
import type { ReactElement } from 'react'

import { commandLine, hidesErrors, splitCommand, statements, statusLine } from '../shell'

/**
 * What a call was given, opened.
 *
 * A shell call reads by its commands: the description the agent gave it as a title, then one row
 * per line, cut where a `;` ends one and keeping it at the end, as the agent would have typed it. The JSON it was
 * stored as is one press away, since that is the record and the rows are a reading of it. Any
 * other call has nothing to cut, so it shows its input as it always has.
 *
 * Two marks ride on the rows. A call the shell reported a nonzero exit for points at the line that
 * status came from, when the command line alone says which; the row's `failed` is otherwise read
 * as being about whichever line looks likeliest. And a line that sends its stderr to /dev/null says
 * so, since a failure there is the one that leaves nothing in the result to explain it.
 */
export function CallInput({ input, exited = false }: { input: unknown; exited?: boolean }): ReactElement {
  const line = commandLine(input)
  const [view, setView] = useState<'commands' | 'input'>('commands')
  const raw = JSON.stringify(input, null, 2)
  const json = <pre>{raw === undefined ? '(no input recorded)' : raw}</pre>
  if (line === null) return json

  const parts = splitCommand(line)
  const lines = statements(parts)
  const pinned = exited ? statusLine(parts) : null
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
            <li key={at} className={at === pinned ? 'status-line' : undefined}>
              <code>{text}</code>
              {at === pinned ? (
                <span
                  className="tag bad"
                  title="A shell reports the status of the last command it ran. The lines above may have failed as well without it showing."
                >
                  exit status from here
                </span>
              ) : null}
              {hidesErrors(text) ? (
                <span
                  className="tag"
                  title="This line sends its stderr to /dev/null, so an error here leaves no message in the result."
                >
                  stderr hidden
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
