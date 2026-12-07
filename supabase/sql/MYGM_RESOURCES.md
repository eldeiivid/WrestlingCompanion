# MyGM Budget and Fans backend

## Installation and verification status

1. Run `inspect_mygm_resources.sql` in the project's Supabase SQL Editor and review **all result sets**: actual producers, table/column grants, RLS policies, triggers and cascading foreign keys. The exported schema and 68-function JSON supplied in this chat do not include those policies or grants. They are the source reviewed for this implementation, not proof of the latest deployed state.
2. Run `mygm_resources.sql` **once**, as the database owner. It is atomic and rolls back on an error. This is an installation script, not an applied Supabase migration. It requires RLS and existing authenticated owner permissions; it does not replace existing policies, widen existing table grants, or use SECURITY DEFINER. It refuses invalid calendar data instead of silently excluding it.
3. Run `verify_mygm_resources.sql` in the SQL Editor. It creates a temporary career using an existing career's valid ruleset/difficulty, switches to `authenticated`, checks owner access and core RPC behavior, and rolls everything back. A failed script must also be rolled back. Then run the full isolated native suite below.
4. Check the existing booking, contract and career-deletion flows in a test career, including a real show closure. Compare enabled totals with `wc_get_mygm_career_header` and inspect any pre-existing movement triggers before production rollout.

Actual validation: **25 integration groups passed** against a **local PostgreSQL 18.6** with a minimal reconstruction of the supplied ledger schema and explicitly identified **fixture RLS policies**. The inspection and rollback smoke SQL also executed against that local fixture; the TypeScript contract passed standalone strict type checking. This is not production RLS verification. Native independent connections exercise real PostgreSQL locks. No SQL has been executed against the remote Supabase project. MCP setup completed and `codex mcp list` reported enabled/OAuth, but no Supabase tools were exposed to the running chat. Live producer/policy inspection, the rollback smoke script on Supabase and real show/contract integration remain pending.

## Final RPC signatures

```sql
public.wc_get_mygm_resource_overview(
  p_game_id uuid, p_resource text,
  p_from_tick integer default null, p_to_tick integer default null
) returns jsonb

public.wc_get_mygm_resource_history(
  p_game_id uuid, p_resource text,
  p_page integer default 1, p_page_size integer default 25,
  p_from_tick integer default null, p_to_tick integer default null
) returns jsonb

public.wc_adjust_mygm_resource(
  p_game_id uuid, p_resource text, p_amount text,
  p_reason text, p_request_id uuid
) returns jsonb
```

`p_resource` is exactly `money` or `fans`. All public RPCs require authentication and ownership of a MyGM career. Functions use `SECURITY INVOKER`, `search_path = ''` and EXECUTE only for `authenticated` (and the owning database role). Two read helpers are similarly restricted and explicitly filter by ownership; trigger functions cannot be called as ordinary functions. No client-facing code was changed. Types are in `../contracts/mygm-resources.types.ts`.

## Financial meaning

Totals are the original settings value **plus the signed movement ledger**. No segment costs, advertised incomes, reported promo effects or `results_payload` values are added again. The original close RPC already reconciles to the user-reported final total. Contract signings/extensions and season-opening reconciliations count even without a show. Initial values are never rewritten by this installation.

For each tick, opening is initial plus every earlier movement, increases are the sum of positive entries, decreases are the **positive magnitude** of negative entries, net is increases minus decreases, and closing is opening plus net. Missing weeks have zero changes and retain the previous closing. Season and week use the absolute career clock: `(tick-1)/50+1` and `(tick-1)%50+1`; starting at tick 48 means season 1, week 48. An initial value is a baseline, not an invented completed week.

The current tick is always `in_progress`; ticks before it are completed. Graph comparisons compare **closing totals**, not weekly net amounts. First career week comparisons are null. `completed_comparison` compares closing totals of `current_tick-2` and `current_tick-1`, and is null until both exist after `start_tick`. It never uses the active week or changes with the requested chart range. `current_week.provisional_*` separately measures the active week's change from its real opening baseline, including the first week. Percentages use `100 * difference / previous_total`, rounded to six fractional digits; a zero denominator yields null. Absolute changes remain signed strings.

Queries return real ledger totals and history even with `enabled=false`. The existing header masks disabled totals to `"0"`; it is intentionally unchanged. Enabled totals match its calculation. Manual writes to disabled resources fail. No new entries are created merely because a query is made.

All integer values that can grow large, including counts, are **decimal strings**; percentages are decimal strings too. Tick, season, week, page and page size are bounded integers. Sums and subtractions use PostgreSQL `numeric` before validating/casting a single stored `bigint`, so summing many entries and negating bigint minimum cannot overflow. Mutation results must be in `[0, 9223372036854775807]`; signed individual amounts support the complete bigint range except zero. Historical totals can still be read without a bigint cast.

## Range and pagination

Omitted `to_tick` is the current tick. Omitted `from_tick` is `max(start_tick, to_tick-49)`. Explicit ranges contain 1–500 inclusive ticks and must stay within `[start_tick,current_tick]`. Opening balances incorporate all preceding movements, even beyond those 500 ticks. `current_total` is always the career total, not a range subtotal. Current/completed summary cards are also independent of the range.

History pages are 1–10000 and page sizes 1–100, default 25. Ordering is `tick DESC, id DESC`, with both count and page computed in the same snapshot. UUID order breaks ties deterministically; it does **not** imply chronological insertion order within a week. Original rows had no timestamp, so no creation timestamp is invented. Across separate requests, new writes may shift offset pages; reset/refetch pagination after a write. Empty pages preserve `total_count` and return `[]`.

Movement references expose the existing `event_id`, `segment_id` and `roster_membership_id` where available. Fan movements do not have segment/contract columns, so those fields are null. `category` preserves the original money category; fan category is null. `request_id` represents a new manual adjustment, not a guessed contract-log relationship.

## Origins and historical preservation

Only origin metadata is backfilled; amounts/descriptions/references are retained. Known producers reviewed from the supplied function export:

| Producer | Existing evidence | Origin |
| --- | --- | --- |
| `wc_sign_mygm_wrestler` | money `category=signing` and membership | `contract_signing` |
| `wc_extend_mygm_contract` | money `category=contract_extension` and membership | `contract_extension` |
| `wc_close_mygm_show` | money `category=show_settlement` and event | `show_settlement` |
| `wc_close_mygm_show` | fan event and its exact existing settlement description | `show_settlement` |
| `wc_confirm_mygm_season_draft` | money `category=season_opening` | `season_opening` |
| `wc_confirm_mygm_season_draft` | fan description matching the exact existing season-opening template and no event | `season_opening` |
| New adjustment RPC | explicit origin and validated request link | `manual` |
| Unrecognized producer/history | preserved without guessing | `other` |

Fan rows had neither category nor origin. Their description template is the available historical evidence; it is not cryptographic provenance. The same classifier stamps new legacy-producer inserts that omit origin. An updated producer can supply its explicit supported origin. Unknown rows **never** become manual solely because `event_id` is null. Check the live producer inventory for changed wording or new categories before installing.

## Manual adjustments, retries and booking

Pass the amount as a canonical signed decimal integer string (e.g. `"-250"`, not a JSON number). Whitespace, plus signs, scientific notation, fractions and leading zeroes are rejected. A reason is required, surrounding whitespace is trimmed using PostgreSQL's POSIX character class, and the trimmed length is 1–500 characters. The canonical resource, amount and trimmed reason are the retry payload. The tick is always chosen from the locked server career; no backdating argument exists.

The request UUID is scoped to a career **across both resources**. An identical retry returns the exact saved response, including the original balance/tick, even if subsequent entries, enabled flags or pending shows changed. A different amount/resource/reason fails. The same UUID in another career is independent and still requires that career's owner. A request trigger constructs the result itself, so direct INSERT access cannot forge stored responses. Foreign keys and movement/request validation prevent orphan or unrelated manual entries, including sessions using immediate constraints.

The new adjustment and every new movement insertion take `wc_games FOR UPDATE`, the same lock as booking, contract operations and season confirmation. This also protects against two debits passing their balance checks concurrently. PostgreSQL's normal transaction isolation/retry rules still apply; under repeatable read/serializable, retry the **entire** transaction on serialization failure using the same request ID.

**First-version booking rule:** adjustments are rejected while **any draft or confirmed show** exists in the career. The results screen is client state and is not tracked by the database; the conservative draft-inclusive gate also covers reopening/reconfirming an old results form. Complete pending shows before adjusting. Completed shows and their retries remain compatible. If booking locks first, the adjustment sees the newly pending show and fails. If adjustment locks first, booking opens afterward against the new balance. Contract expenses already existing during a confirmed show retain their existing behavior; this change does not redefine legacy final-balance settlement or attempt to fix every source of stale client state. A future optimistic balance/revision protocol can relax this gate in a coordinated frontend/backend change.

Pending season transitions also block new manual requests via the existing readiness check; overview reports `season_transition`. Existing financial operations continue writing to their same tables and the header/close function signatures remain unchanged.

Movement and request history becomes append-only, enforced by triggers as well as request-table grants. Corrections use opposite-sign compensating entries with a new request ID and explanation. Only cascading removal after the **parent career itself** has been removed is allowed. Existing FK cascades must support `wc_delete_mygm_career`; inspect them before installation. Trigger invariants apply to existing producers too: enabled feature, owner, supported nonnegative total and calendar limits. Any external/background producer must already execute with an authenticated owner context; verify this from the live inventory.

## SQL and JSON examples

```sql
select public.wc_get_mygm_resource_overview('<career-uuid>','money',48,53);
select public.wc_get_mygm_resource_history('<career-uuid>','fans',1,25,48,53);
select public.wc_adjust_mygm_resource('<career-uuid>','money','-250',
  'Corrected an incorrectly reported show payout.','<request-uuid>');
```

Exact example responses are in `../contracts/mygm-resources.examples.json`. Use the same overview/history contracts for both screens and switch only the resource argument. Retain the request ID after a timeout and retry with the same canonical payload. Refresh overview, history and career header after a successful mutation; the retry response is a historical snapshot.

## Local test commands

On Windows x64 with Node 24:

```powershell
npm install --prefix supabase/tests/runtime --no-save --package-lock=false --ignore-scripts embedded-postgres@18.6.0-beta.19 pg@8.16.3
node supabase/tests/resources.test.mjs
```

Dependencies and native PostgreSQL clusters stay in ignored paths under `supabase/tests`; the app package manifest/lockfile are unchanged. Test PostgreSQL listens only on `127.0.0.1` on an ephemeral port, uses a disposable local cluster and is stopped in `finally`. It is never pointed at production. Existing test-cluster directories are retained for debugging; no shared database directory is deleted.

The suite checks totals, empty weeks, mid-season starts, season boundaries, range openings, zero/missing comparisons, pagination/origins/references, both signs and resources, bigint boundaries, invalid input, disabled features, pending shows and season transitions, immutable history, idempotency conflicts/snapshots, owner isolation, EXECUTE restrictions, career cascade deletion and independent-session races. Its producer inserts reproduce ledger shapes rather than claiming to execute the full exported show/contract functions. The live smoke script is deliberately separate.

## References

- [PostgreSQL aggregate return types](https://www.postgresql.org/docs/current/functions-aggregate.html): bigint sums return numeric.
- [PostgreSQL row locking](https://www.postgresql.org/docs/current/explicit-locking.html).
- [Supabase row level security](https://supabase.com/docs/guides/database/postgres/row-level-security).
