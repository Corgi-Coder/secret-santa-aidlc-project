# Personas

From the request (`docs/initial-request.md`) and `inception/requirements-analysis/requirements.md`. The questions file (Q3) limits stories to these two personas.

## Omar the Organizer (primary)

| Field | Value |
|-------|-------|
| Role | Hosts a party and runs its Secret Santa; in this project he is also the owner whose computer hosts the app |
| Goals | Set up the event in one sitting; let whoever wants to take part join themselves; start the draw when people are in; optionally take part himself |
| Pain points | Doesn't know in advance who will take part; must not learn who has whom; cannot chase people by email (the app sends none) |
| Context | Uses a computer, usually the one hosting the app; keeps a private organizer link |
| What he must never see | A list of matches; a guest's answers |

## Sally Santa (primary)

| Field | Value |
|-------|-------|
| Role | Party guest who chooses to take part |
| Goals | Join with her name, email and answers; fix or withdraw her entry before the draw; after the draw, see whom she buys for and what they like, early enough to plan |
| Pain points | May not see her recipient before the party; may lose her link; has no account |
| Context | Opens the event link on her own phone or computer, away from the host's home |
| What she must never see | Anyone's match but her own; other guests' names before the draw |

## Relationships and Priority

- Omar creates the event and shares the event link; Sally joins through it. Omar starts the draw; Sally then sees her match.
- When Omar takes part, he joins exactly as Sally does and sees his match only through his own personal link.
- Both are primary: the app has no value without either.
