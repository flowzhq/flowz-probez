import { join } from 'node:path'

import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, beforeAll, expect, test } from 'vitest'

import { makeStore, openApp, SESSION } from './harness'
import type { App } from './harness'

/** What Claude Code hooks told the agent, in the round inspector: by the prompt, and by the call. */

let app: App

beforeAll(async () => {
  app = await openApp('/', await makeStore(join(import.meta.dirname, '..', '..', 'test', 'fixtures', 'hooks-session.jsonl')))
})

afterAll(async () => {
  await app?.close()
})

test('prompt hooks are part of what was asked, and a tool hook sits under the call it was about', async () => {
  const user = userEvent.setup()
  await app.go(`/p/${app.slug}/s/${SESSION}/t/1?r=0`)
  const inspector = await waitFor(() => {
    const head = document.querySelector<HTMLElement>('.inspector-head')
    expect(head).not.toBeNull()
    return head!.closest<HTMLElement>('.inspector')!
  })

  expect(within(inspector).getByText(/read 2 hook answers · 94 chars/)).toBeTruthy()
  const asked = within(inspector).getByRole('heading', { name: 'Asked' }).parentElement!
  const prompt = within(within(asked).getByRole('list', { name: 'Hook answers' }))
  expect(prompt.getByText('SessionStart hook · 30 chars')).toBeTruthy()
  expect(prompt.getByText('UserPromptSubmit hook · 64 chars')).toBeTruthy()
  // The text itself is there to unfold.
  expect(prompt.getByText('Start every task at the flows.')).toBeTruthy()

  // The call: the round after it read these, but they are shown where the reader looks for them.
  const call = inspector.querySelector<HTMLElement>('.call')!
  expect(within(call).getByText('2 hook answers')).toBeTruthy()
  await user.click(within(call).getByRole('button', { expanded: false }))
  const byCall = within(within(call).getByRole('list', { name: 'Hook answers' }))
  expect(byCall.getByText('PreToolUse hook · 45 chars')).toBeTruthy()
  expect(byCall.getByText('PostToolUse hook · 35 chars')).toBeTruthy()
})

test('the round that read the tool hooks counts them, and shows none under a prompt it did not have', async () => {
  await app.go(`/p/${app.slug}/s/${SESSION}/t/1?r=1`)
  // Waited on by its own count, since round 0's inspector is the one on screen until this loads.
  const count = await screen.findByText(/read 2 hook answers · 80 chars/)
  const inspector = count.closest<HTMLElement>('.inspector')!
  expect(within(inspector).queryByRole('heading', { name: 'Asked' })).toBeNull()
})
