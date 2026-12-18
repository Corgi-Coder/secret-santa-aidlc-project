# Contract Design — Questions

Context: one app on the owner's computer (Units Generation Q3), five Units where U2-U5 each build on U1 (`inception/units-generation/unit-of-work-dependency.md`), five building blocks (`inception/domain-design/components.md`), requirements NFR2 (link secrets), NFR3 (plain text), NFR10 (simultaneous actions). The contracts to pin down are: the web addresses and requests that browsers use (the only boundary outside the app), the functions each building block offers the others (U1 defines them, U2-U5 use and extend them), and the stored data (U1 defines it, all Units use it). No technology is chosen here.

## Q1. [Architect] How do the pages talk to the app?

A. Ordinary web pages and forms; small background requests only for autosave and the dialogs, and every page still shows its current state when reloaded
B. A single-page app: the browser loads once and everything else is background data requests
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [Architect] Who owns each contract, and how may later Units change it?

A. U1 owns all three contracts; later Units may add new addresses, fields and functions, but changing or removing an existing one means updating the contract and every test that uses it in the same piece of work
B. Each Unit owns the addresses and functions it adds; U1 owns only what it builds
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [Architect] How are errors reported across the boundaries?

A. One fixed set: "this input breaks a rule" (with the field and message), "not found" (the same answer for every unknown link), "not allowed now" (locked by the draw, event full, email taken) and "something went wrong" (no details); nothing retries by itself, the person presses again
B. Each Unit chooses its own error answers
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [Architect] How are contract changes versioned?

A. No version numbers: one app is started as a whole, so a contract and its code change together in one merge; a change to stored data ships with an upgrade step, run after the usual backup
B. Version every address and stored-data layout (v1, v2)
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Contracts (context): three: the web addresses and requests browsers use (the only boundary outside the app), the functions each building block offers the others, and the stored data.
- Pages (Q1): ordinary web pages and forms; small background requests only for autosave and the dialogs; reloading any page shows its current state.
- Ownership (Q2): U1 owns all three contracts; later Units may add addresses, fields and functions; changing or removing an existing one updates the contract and every test using it in the same piece of work.
- Errors (Q3): one fixed set: breaks a rule (field and message), not found (identical for every unknown link), not allowed now (locked by the draw, full, email taken), something went wrong (no details); nothing retries by itself.
- Versions (Q4): none; a contract and its code change together in one merge; stored-data changes ship with an upgrade step run after the usual backup.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
