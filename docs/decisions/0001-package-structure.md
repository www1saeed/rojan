# ADR 0001: Fewer packages than proposed

Status: accepted for 0.1

The specification proposes 16 packages and warns against splitting too much. Release 0.1 has three.
The three calendars share one package, because they are small, always used together and convert
through the same day number. `event-engine`, `recurrence`, `storage`, `ical`, `notifications` and the
sync packages follow with the milestones that need them. There is no `ui` package until a second app
needs shared components.
