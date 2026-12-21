import { join } from 'node:path'

import { screen, within } from '@testing-library/react'
import { afterAll, beforeAll, expect, test } from 'vitest'

import { makeStore, openApp, SESSION } from './harness'
import type { App } from './harness'

/** Why a session-start hook ran, and a call a hook refused, as the round inspector shows them. */

let app: App

beforeAll(async () => {
  app = await openApp('/', await makeStore(join(import.meta.dirname, '..', '..', 'test', 'fixtures', 'hooks-blocked-session.jsonl')))
})

afterAll(async () => {
  await app?.close()
})

test('a refused call says so on its row, with the refusal under it before the call is opened', async () => {
  await app.go(`/p/${app.slug}/s/${SESSION}/t/1?r=0`)
  const head = await screen.findByText('blocked by hook')
  const call = head.closest<HTMLElement>('.call')!
  // Closed, and still showing which hook spoke about it.
  expect(within(call).getByRole('button', { expanded: false })).toBeTruthy()
  const answers = within(within(call).getByRole('list', { name: 'Hook answers' }))
  expect(answers.getByText('PreToolUse hook · blocked the call · 127 chars')).toBeTruthy()

  const inspector = call.closest<HTMLElement>('.inspector')!
  expect(within(inspector).getByText('SessionStart hook · at startup · 19 chars')).toBeTruthy()
})

test('the briefing read again after a compaction says that is why', async () => {
  await app.go(`/p/${app.slug}/s/${SESSION}/t/2?r=2`)
  expect(await screen.findByText('SessionStart hook · after compaction · 26 chars')).toBeTruthy()
})
