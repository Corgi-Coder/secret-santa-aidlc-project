# Requirements: Secret Santa Web App (first version)

Inputs: the request (`docs/initial-request.md`), the intent statement (`ideation/intent-capture/intent-statement.md`), the scope document (`ideation/scope-definition/scope-document.md`), the constraint register (`ideation/feasibility/constraint-register.md`), the rough mockups (`ideation/rough-mockups/wireframes.md`, screens S1-S7), the team practices (`inception/practices-discovery/team-practices.md`) and the answers in `requirements-analysis-questions.md` (Q1-Q8). Tags in brackets give each requirement's origin: [req] request, [IC Qn] intent capture, [SD Qn] scope definition, [RM Qn] rough mockups, [RA Qn] this stage, [TP] team practices, [CR] constraint register, [PR] project rules.

## Intent Analysis

An organizer wants to run one Secret Santa for a party without knowing in advance who will take part. Guests join themselves and answer the organizer's questions. When the organizer starts the draw, each participant privately learns whom they buy for and sees that person's answers, early enough to choose a fitting gift. The app runs on the owner's own computer and guests reach it from their own devices. It sends no emails. The request is a new product (greenfield), single-component, standard complexity.

## Functional Requirements

### FR1 Event setup

- **FR1.1** The system shall let the organizer create an event with a name (required), gift expectations (plain text, optional) and a choice of whether the organizer takes part in the draw. [req] [SD Q1] [SD Q3]
  - Given no event exists, when the organizer submits S1 with a name, then the event is created and the organizer page opens.
  - Given the name is empty or only spaces, when the organizer submits, then "Give your event a name" appears under the field and nothing typed is lost.
- **FR1.2** When an event is created, the system shall create a private organizer link and a separate event link, and show both on the organizer page, each with a Copy button and a note that the organizer link must be kept private. [RM Q2]
- **FR1.3** The system shall hold one event at a time. While an event exists, the start page shall say an event is already set up instead of offering to create another. [SD Q2]

### FR2 Organizer page

- **FR2.1** Until the draw, the organizer shall be able to change the gift expectations. [req]
- **FR2.2** Until the draw, the organizer shall be able to add, edit and delete questions and mark each as required or optional, up to 20 questions. [req] [SD Q5] [RA Q5]
  - Editing a question's wording keeps the answers already given; deleting a question removes its answers; a new required question shows as unanswered for guests who already joined, and they are asked for it the next time they open their entry. (Assumption from [RA Q5].)
- **FR2.3** The organizer page shall show the names of everyone who has joined and the total, and an empty-state message when no one has. It shall never show answers or matches. [RM Q4]
- **FR2.4** Until the draw, the organizer shall be able to change whether they take part. When they take part, they join through the event page like any guest (FR3); the organizer page shall say whether they have joined yet. [SD Q3] [RM review R-03]
- **FR2.5** The organizer page shall also open from the owner's own computer (the one hosting the app) without the organizer link, and there it can show the organizer link again. From any other device, the organizer page opens only with the organizer link. [RA Q2] [RA Q8]
- **FR2.6** The organizer shall be able to delete the whole event after confirming a message that names what will be removed. Deleting removes every guest, answer, question, match and link; afterwards every old link shows the not-found page and a new event can be created. [RA Q7]

### FR3 Joining

- **FR3.1** Before the draw, the event page shall show the event name, the gift expectations, how many people have joined (no names) and the join form. [RM Q3]
- **FR3.2** To join, a guest shall give a name, an email and an answer to every required question; optional questions may be left blank. [req] [RA Q3] [RA Q8]
  - Given a required field is missing or the email is not in a valid form, when the guest presses Join, then a message names each field to fix, a summary appears at the top, and everything typed is kept.
- **FR3.3** The system shall refuse a second join with an email already in the event (compared ignoring case and surrounding spaces), with a message saying to use the personal link or ask the organizer. [RA Q4] [RA Q8]
- **FR3.4** After a successful join, the system shall show the guest's personal link once on S4, with a Copy button, advice to save it, and a line saying the organizer can re-send it if lost and could then see their match. [RM Q1] [RM Q8] [RM Q9]
- **FR3.5** The system shall refuse joins once 20 people have joined, saying the event is full. [RA Q6]
- **FR3.6** After the draw, the event page shall say joining is closed and offer no form. [SD Q4]

### FR4 A guest's own entry

- **FR4.1** Until the draw, a guest's personal link shall open their entry, where they can change their name, email and answers, under the same rules as FR3.2 and FR3.3. [SD Q8]
- **FR4.2** Until the draw, a guest shall be able to withdraw after confirming. Their entry and answers are removed and their personal link then shows "This entry was removed" with a link to the event page. Joining again gives a new personal link. [SD Q8] [RM review R-05]

### FR5 The draw

- **FR5.1** Start the draw shall be available only when at least 3 people have joined; otherwise it is disabled with the reason in text. [RA Q1] [RA Q8]
- **FR5.2** Starting the draw shall ask for confirmation, stating that afterwards nobody can join, edit, withdraw or redo it. [SD Q4]
- **FR5.3** The draw shall give every participant exactly one other participant to buy for, never themselves, and every participant exactly one giver. [req] [IC Q3]
  - Given 3 to 20 participants, when the draw runs, then every participant appears exactly once as a giver and exactly once as a recipient, and no one has themselves.
- **FR5.4** Every valid set of matches shall be possible, chosen by a random source that is passed into the draw logic so tests can fix it. [IC Q3 "fair draw"] [TP]
- **FR5.5** After the draw, the system shall refuse every change: joining, editing or withdrawing an entry, changing expectations or questions, changing whether the organizer takes part, and running the draw again. Only deleting the whole event (FR2.6) remains. [SD Q4]
- **FR5.6** The draw shall run at most once, even if Start the draw is pressed twice or from two devices at once.

### FR6 Seeing your match

- **FR6.1** After the draw, a participant's personal link shall show the name of the person they buy for, the gift expectations and that person's answers to each question, with "(No answer)" for a blank optional one. [req] [IC Q9]
- **FR6.2** The match page shall show only that participant's own match. [IC Q6]

### FR7 Re-sharing a lost personal link

- **FR7.1** Before and after the draw, the organizer page shall let the organizer choose a guest, listed by name and email, and show that guest's personal link with a Copy button and a warning that opening it shows who that guest buys for. [RM Q8] [RM Q9]

### FR8 Links

- **FR8.1** An unknown or mistyped link shall show a not-found page that suggests checking the link or asking the organizer, without saying which kind of link it was. [RM S7]

## Non-Functional Requirements

- **NFR1 Secrecy.** No page shall show more than one match. The organizer page shall never list matches. A match is visible only through its giver's personal link; the organizer can see a match only by opening one guest's link to re-share it (FR7.1). This replaces the intent statement's "0 people other than the giver" metric, as the owner decided in rough mockups Q9. [IC Q6] [RM Q9]
- **NFR2 Link secrets.** Each organizer link and personal link shall carry a random secret of at least 128 bits, so it cannot be guessed or worked out from other links. The event link alone opens no organizer page and no entry. [RM Q1] [RM Q2]
- **NFR3 Plain text.** Everything a person types (event name, expectations, questions, names, emails, answers) shall be shown back as plain text, never run as HTML, code or part of a CSS selector. Test: entering `<b>x</b><script>alert(1)</script>` in every field shows those exact characters and runs nothing. [PR]
- **NFR4 Accessibility.** Every screen shall meet WCAG 2.1 AA: everything works by keyboard with a visible focus, every field has a visible label, errors are given in text, status is never shown by colour alone, and pages work at 200% zoom. [RM Q7]
- **NFR5 Devices.** The app shall work in the current versions of Chrome, Edge, Firefox and Safari on computers, and on phone screens from 320 pixels wide without sideways scrolling. Layout is designed computer-first. [RM Q5]
- **NFR6 Speed.** With 20 participants, the app on the owner's computer shall answer 95% of page requests within 1 second, measured at the host.
- **NFR7 Availability and data safety.** The app shall be reachable from guests' own devices whenever the owner's computer and the app are running, from the first join until the party. Every accepted change shall survive the app or computer restarting, and a change interrupted mid-way shall leave either the old or the new state, never a mix. [CR TC1-TC3] [TP]
- **NFR8 Minimal personal data.** The app shall store only the event, its questions, and each guest's name, email, answers and match. It shall use no analytics or outside services and keep no data after the event is deleted. [CR RC2] [IC Q8]
- **NFR9 Input limits.** Event name and guest name: 1-60 characters; email: up to 254 characters; each answer: up to 1,000; gift expectations: up to 2,000; each question: 1-200; at most 20 questions. Longer input is refused with a message naming the limit; text is trimmed of surrounding spaces; long text wraps without breaking the layout.
- **NFR10 Simultaneous actions.** Two actions at the same moment (for example a join while the draw starts, or the same form sent twice) shall end as if done one after the other: no duplicate entries, and nothing joins or changes after the draw.
- **NFR11 Error logging.** The app shall record its errors on the owner's computer without names, emails, answers or link secrets.
- **NFR12 Testability.** Following the team practices, requirements are built test-first with at least 80% line coverage. The draw logic is kept apart from page code, with its random source passed in. [TP]
- **NFR13 Cost.** The app and its way of reaching guests shall cost $0. [CR OC1]

## Constraints

- Hosted on the owner's own computer; guests use their own devices remotely; the way guests reach it (for example port forwarding or a tunnel) is proposed in Application Design. [CR TC1-TC4]
- No outside integrations; code is kept on GitHub (private). [CR TC5]
- Nothing new (library, framework or tool) is added without the owner's yes; the stack is chosen in Inception. [CR TC6-TC7] [PR]
- $0 budget; ready within 2 weeks of 2026-12-17. [CR OC1-OC2]
- No regulation applies; personal data kept minimal and private. [CR RC1-RC2]
- No emails or other notifications. [CR RC4]

## Assumptions

| ID | Assumption | Why | Source |
|----|-----------|-----|--------|
| A1 | The draw needs at least 3 people | With 2, each would know the other's giver | [RA Q8] |
| A2 | The organizer page also opens from the hosting computer and can show the organizer link again | The owner hosts the app, so their own computer is the safe way back | [RA Q8] |
| A3 | Name and email are both required | Helps the organizer tell guests apart and re-share the right link | [RA Q8] |
| A4 | A second join with the same email is refused | Stops duplicate entries, since the organizer cannot remove entries | [RA Q8] |
| A5 | Until the draw, edited questions keep their answers, deleted ones lose them, new required ones show as unanswered | Recommended default for the open question | [RA Q5] |
| A6 | The owner can technically read the stored data on their own computer | The data lives there | feasibility A2 |
| A7 | Guests keep their personal link themselves; the app never sends it | No emails | [IC Q8] |

## Out of Scope

- The organizer adding, editing or removing guests. [SD Q1]
- Emails or other notifications. [IC Q8]
- Rules about who cannot draw whom. [SD Q6]
- More than one event at a time, and past events. [SD Q2]
- Any change after the draw, including a redo. [SD Q4]
- Accounts and passwords for guests. [RM Q1]
- Measuring how happy recipients are with their gifts. [IC revision]

## Open Questions

- Which way guests reach the owner's computer (port forwarding, a tunnel or another free option), and how that keeps link secrets private in transit: Application Design. [CR TC4]
- The technology stack, test tooling, coverage tool and backup method: Application Design, with the owner's yes for anything new. [TP]
- A1-A5 are assumptions the owner can change at this stage's approval point.
