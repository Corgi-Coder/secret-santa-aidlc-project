# Feasibility & Constraints — Questions

Context: the approved intent statement (`ideation/intent-capture/intent-statement.md`) says organizers and guests on their own devices must see the same event: guests opt in, answer the host's questions, and later see their own match and that person's answers. That data has to live somewhere every guest can reach.

## Q1. [Product owner] Where may the event's data be kept?

Guest names, emails, answers and the matches have to be reachable by every guest from their own phone or computer, so they cannot stay only on the organizer's computer.

A. On an online hosting service: that is fine
B. On an online hosting service, but only a free, well-known one
C. Only on my own computer (guests would then have to use my computer or my home network)
D. Not yet defined
X. Other (please specify)

[Answer]: X. I'll host from my computer, but guests shouldn't have to physically be at my computer or home

## Q2. [Product owner] What can you spend on running the app?

A. Nothing: free tiers only ($0 a month)
B. Up to about $5 a month
C. Up to about $20 a month
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] Which online accounts can the app use?

A. GitHub only
B. GitHub plus a cloud account I already have (please name it)
C. GitHub, and I am willing to open one new free account if needed
D. Not yet defined
X. Other (please specify)

[Answer]: D

## Q4. [Product owner] When does the first version need to work?

The intent says a real party is coming this season.

A. Within 1 week
B. Within 2 weeks
C. Before the end of December 2026, with no fixed party date yet
D. Not yet defined
X. Other (please specify, for example the party date)

[Answer]: B

## Q5. [Developer] What may be installed on this computer to build the app?

Git, the GitHub CLI and the aidlc tool are installed; Node.js is not.

A. Anything the build needs, as long as I say yes to each one first
B. Only what is already installed
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q6. [Product owner] What rules apply to the guests' personal data?

Guests type their names, emails and gift answers, and other guests see some of it.

A. No formal regulation; just keep it private to the event and collect no more than needed
B. A specific regulation applies (please name it, for example GDPR)
C. Not identified
X. Other (please specify)

[Answer]: A

## Q7. [Product owner] Must the app connect to any other system?

A. None: it stands alone, with its code kept on GitHub
B. Yes (please name the system)
C. Not identified
X. Other (please specify)

[Answer]: A

## Q8. [Product owner] When must the app be reachable while it runs on your computer?

Follow-up to Q1: guests can reach an app hosted on your computer only while that computer is switched on, awake and online.

A. All the time, from when guests start opting in until the party (the computer stays on)
B. Only during times I announce to guests
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q9. [Developer] How should guests reach your computer from outside your home?

Follow-up to Q1: a home computer is not reachable from the internet by default; a way in has to be opened, and each way has security trade-offs.

A. Router port forwarding straight to my computer
B. A free tunnelling service that gives my computer a public web address (may need an account, see Q3)
C. Let Inception compare the options and propose one
D. Not yet defined
X. Other (please specify)

[Answer]: C

## Consolidated Summary Confirmation

- Hosting (Q1): the app runs on the owner's own computer, and guests reach it from their own devices without being at the owner's home.
- Budget (Q2): $0, free tiers only.
- Accounts (Q3): not yet defined beyond GitHub.
- Deadline (Q4): the first version must work within 2 weeks (by about 2026-12-31).
- Installs (Q5): anything the build needs, but only after the owner says yes to each one.
- Personal data (Q6): no formal regulation; keep data private to the event and collect no more than needed.
- Integrations (Q7): none; the app stands alone and its code lives on GitHub.
- Uptime (Q8): the owner's computer stays on and reachable from when guests start opting in until the party.
- Outside access (Q9): Inception compares the ways in (such as router port forwarding or a tunnelling service) and proposes one.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
