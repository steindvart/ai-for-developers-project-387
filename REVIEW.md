# Review criteria

The independent reviewer (`.github/workflows/claude-review.yml`) receives this file from the base branch with every pull request. Report confirmed defects only, each with the file and line, the conditions under which it breaks, the consequence for the guest or the owner, and a severity. When nothing is confirmed, say so plainly. Formatting and lint belong to `mise run check`.

## Calendar invariants

- A booked or overlapping time never becomes a bookable slot again. Two bookings never overlap, even of different event types; one may start exactly when the previous ends. The SQLite trigger from ADR 0003 stays the last line of defence, and a lost race answers 409 `slot_taken`.
- Slots follow ADR 0004: owner time zone `Europe/Moscow`, Monday to Friday 09:00–18:00, a 15-minute slot step, a 14-day booking window counted in the owner time zone, no slot that has already started, every slot wholly inside working hours.
- Times cross the API as UTC instants. The UI shows them in the owner time zone with its note. Look for off-by-one errors at midnight, at the window edge and at the end of working hours.
- The guest path keeps working end to end: event type → slot → name and email → confirmation, and the 409 path keeps the typed name and email.
- The owner area changes only when the spec says so.

## Contract and data

- The API changes only through `api/main.tsp` and `mise run gen`; generated files are never edited by hand.
- Guest input is validated on the server, not only in the form. Text that leaves the app (links, files, headers) is encoded for its format.
- A schema change comes with a goose migration and keeps existing rows valid.

## Scope and evidence

- The change matches the spec and the maintainer's approval linked in the PR. Missing links, behaviour outside the approved scope or an unchecked acceptance criterion are findings.
- Tests cover the spec's main and negative scenarios at the seams the spec names, and the neighbouring scenario still passes. A test that would pass without the new behaviour is a finding.
- The PR description fills the template: checks with commands, run links and the checked SHA, the risk and the rollback. The depth of checking matches the consequence of an error, not the number of changed lines.

## Risk that needs a human

- Changes to `.github/workflows/`, permissions, tokens or secrets are always flagged for a separate human decision, whatever their size.
