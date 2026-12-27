# ADR0004: Configured concept-study eligibility and rate assessment

Status: Accepted; publication requires the prospective protected release path.
Story site2610 / Feature2604 / Epic2602; host consumer site2618.
Inherited stored flag: harmony.actor.knowledge.enabled, verified default off.
Implementation Task: training66.

## Reuse and responsibility

Released training1.0.12 owns institutional prerequisites, instruction access and
mastery distinctions. Released spellcraft0.2.0 validates declared learned casts,
current caster/resource/focus/target facts and one-use proposals. It neither
authors arbitrary new laws nor grants learned spells. Runtime0.4.0 retains one
integer concept value and accepted evidence, separate from recall and mastery.
None implements generic configured full-understanding prerequisite portions or
complexity/fundamentality study rates. Add that small pure assessment here before
the site binds its actual MCC rules; do not duplicate it in a private game or put
MCC policy in the reusable actor core.

## Decision

Add an optional `@plasius/training/concepts` entry. The legacy root remains lazy
and unchanged. A bounded JSON policy supplies all concept definitions,
observable qualifying sets, exact rational prerequisite portions, explicit
understanding scale and integer gain rows keyed by complexity/fundamentality.
No world catalogue, numeric balance or trait rule is built in. Qualifying sets
contain only declared observable concepts, no duplicates/self references. Only
earned values at the configured cap count as fully understood; averages,
observation counts, partial snapshots and personality cannot replace them.
Use exact integer comparisons for portions, avoiding floating-point threshold
rounding. Empty prerequisite sets require the explicit0/1 gate.

Each rate row has positive witnessing<experiencing<learning gains; comparable
higher complexity/fundamentality rows must not grant faster gains. Rows are
explicit policy, not an invented universal formula or fixed MCC constant.
Distinct admitted facets contribute once. Calculate with exact bounded integers
and cap before converting back to the actor's safe-integer scale. This avoids
fractional credit loss and never makes suitable practice unable to progress.
Repeated transport must still be rejected by the host journal before assessment;
distinct intentional experiences may reinforce under game policy.

Study requires the learning facet and its prerequisite gate. Experience accepts
witnessing/experiencing facets only and requires an observable concept, preventing
an unobservable foundation from bypassing study admission by changing the method.

The helper returns eligibility and a proposed exact-before/exact-after concept
value, never an award, receipt, ability, personality classification, action plan
or mutation. Complete owner-scoped snapshot references and policy revision must
match, but their shape/equality is not authentication. The host must load exact
committed character knowledge, authenticate actual independent study/experience,
apply stored rollout/current world rules and atomically publish the accepted
outcome/receipt. Correction and verified mastery remain separate decisions;
neither this helper nor recall decay changes an existing ability. Authored and
novel compatible discoveries still require spellcraft/world feasibility and
actual practice evidence. No trait prevents delicate study or grants mastery.

Policy and assessment are private host data, not automatic character/model
projections. Return no prerequisite IDs, hidden facts or catalogue counts on
denial. Actual visible study offers and explanations require the site knowledge
boundary. No model, I/O, database, action queue, time read or replay callback is
added. The host supplies the flag; absent/false cannot assess new study. Rollback
preserves accepted understanding/mastery and permits separate receipt recovery.

## Validation and release hold

TDR0002 defines requirements-first cases and installed consumers. Require all
metrics>=80%, every changed source/config in combined real LCOV, strict changed
test types, dual build/pack, audit, README/Unreleased, source CI and review.
No publication or live dependency adoption before the approved production
workflow and exact public artifact qualification.

Existing training65 records absent historic protected-merge/approval evidence.
Do not rewrite that history or alter old tags/artifacts. On27December2026 the
user explicitly approved applying the concrete prospective safeguards while
keeping the historical gap open. Main now requires exact successful CI checks
and resolved review threads with admin enforcement; production requires the
named zephod111r reviewer and the main branch. Record actual new source/main/CD
and artifact evidence before closure. Those controls are current prospective
evidence and cannot establish historical approval.
