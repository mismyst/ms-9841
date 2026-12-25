# Supabase Integration — Technical Implementation

This document describes the Supabase integration used by this project, the key functions (frontend + backend), their parameters and return shapes, and short usage examples.

## Overview
- Purpose: integrate authentication, user profiles, tasks CRUD, and realtime updates via Supabase.
- Files: primary client is in `lib/supabase.ts`; auth helpers in `lib/auth.ts`.

## Environment variables
- `SUPABASE_URL` — public Supabase URL
- `SUPABASE_ANON_KEY` — public anon key for client usage
- `SUPABASE_SERVICE_ROLE_KEY` — server-only service role key (keep secret)

## Supabase client (lib/supabase.ts)
Typical client export:

```ts
import { createClient } from '@supabase/supabase-js'
export const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!)
```

Server usage (Node.js / functions) uses `SUPABASE_SERVICE_ROLE_KEY` instead of anon key.

## Auth functions
These are helper-level functions (examples in `lib/auth.ts`). All functions return the Supabase response shape `{ data, error }`.

- `signInWithOTP(phone: string)`
  - Params: `phone` — E.164 string (e.g. `+15551234567`)
  - Returns: Promise<{ data: AuthResponse | null, error: Error | null }>
  - Notes: triggers Supabase phone OTP flow.

- `verifyOTP(phone: string, token: string)`
  - Params: `phone`, `token` — the 6-digit OTP
  - Returns: user session or error

- `signOut()`
  - Params: none
  - Returns: logout result

Usage (frontend):

```ts
const { data, error } = await supabase.auth.signInWithOtp({ phone })
// then verify: supabase.auth.verifyOtp({ phone, token })
```

## User profile functions
- `fetchUserProfile(userId: string)`
  - Params: `userId` — Supabase auth `id`
  - Returns: `{ data: Profile | null, error }`

- `upsertUserProfile(profile: ProfileInput)`
  - Params: fields such as `{ id, full_name?, avatar_url?, campus? }`
  - Returns: upsert result

Example:

```ts
const { data, error } = await supabase.from('profiles').upsert(profile)
```

## Tasks functions (CRUD)
Table: `tasks` (assumed columns: `id`, `title`, `description`, `owner_id`, `assignee_id`, `status`, `created_at`, `due_at`, `location`, `anonymous`)

- `createTask(task: TaskInput)`
  - Params: `task` — object with `title`, `description`, optional `due_at`, `location`, `anonymous`, `assignee_id`
  - Returns: `{ data: Task | null, error }`

- `getTasks(filters?: TaskFilter)`
  - Params: optional filters e.g. `{ ownerId?, assigneeId?, status?, limit?, offset? }`
  - Returns: list of tasks

- `getTaskById(id: string)`
  - Params: `id`
  - Returns: single task row

- `updateTask(id: string, updates: Partial<TaskInput>)`
  - Params: `id`, `updates`
  - Returns: updated row

- `deleteTask(id: string)`
  - Params: `id`
  - Returns: deletion result

Examples:

```ts
// create
await supabase.from('tasks').insert([task])

// read
const { data } = await supabase.from('tasks').select('*').eq('status','open')

// update
await supabase.from('tasks').update(updates).eq('id', id)

// delete
await supabase.from('tasks').delete().eq('id', id)
```

## Realtime / Subscriptions
Use Supabase Realtime (listen to `tasks` channel):

```ts
const subscription = supabase.channel('public:tasks')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, payload => {
    // payload.new / payload.old
  })
  .subscribe()

// unsubscribe: supabase.removeChannel(subscription)
```

## Server-side (service role) functions
Use `createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)` only on trusted server environments. Examples:

- Bulk operations (bypass RLS)
- Generating one-time admin tasks
- Sending notifications via secrets

Example Node.js snippet:

```js
import { createClient } from '@supabase/supabase-js'
const supabaseAdmin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
await supabaseAdmin.from('tasks').update({ status: 'closed' }).lt('due_at', new Date())
```

## Error handling
- Supabase responses: check `error` before using `data`.
- For user-facing messages, map `error.message` to friendly text and log details server-side.

## Tips & Best practices
- Use RLS policies and ensure `profiles` table row-level security allows users to read their own profile.
- Keep `SERVICE_ROLE_KEY` out of client bundles and environment variables on the server only.
- Use `select()` projections to limit returned columns.

## Reference: key functions summary
- `supabase.auth.signInWithOtp({ phone })`
- `supabase.auth.verifyOtp({ phone, token })`
- `supabase.from('profiles').upsert(profile)`
- `supabase.from('profiles').select(...).eq('id', userId)`
- `supabase.from('tasks').insert(...)`
- `supabase.from('tasks').select(...).eq(...)`
- `supabase.channel(...).on('postgres_changes', ...)`

## Where to look in this repo
- Auth helpers: `lib/auth.ts`
- Client setup: `lib/supabase.ts`
- UI components that call these helpers: files under `components/` and `app/` screens

---
If you want, I can:
- add inline TypeScript type definitions for `Profile`, `Task`, and `TaskInput` in this doc;
- generate ready-to-copy snippets for `lib/auth.ts` and `lib/supabase.ts` using this project's patterns.
