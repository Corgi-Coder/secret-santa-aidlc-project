# Initial request (verbatim, 2026-12-17)

Build a web app to facilitate Secret Santa exchange.

Here are a few personas:

Omar the Organizer - This is the person organizing the secret santa.  They'll want to add, edit, or remove names/emails of people from the event.  They'll also want to set expectations for gifts (e.g. amount to spend, no gag gifts).  This can just be text for now.  They'll also want a simple way to allow people to opt-in to the event.  Imagine Omar is hosting a party and wants to also do a Secret Santa, but maybe not everyone wants to participate.  He needs a way within the web app to let people opt in and add themselves to the list.  Omar will also want to provide a list of questions people can answer to help their secret santa with some gift ideas.  At some point after populating the list, Omar will want to "start" the secret santa.  This will assign each person someone else from the list of guests.

Sally Santa - This is a party guest that will be participating in the secret santa.  If Omar didn't add them to the event already, they should be able to come to the event page and add their name and answer the questions Omar has provided.  Once Omar has started the secret santa event, Sally should be able to come to the site see who she's getting a gift for, and the answers to the questions that person put in.

## Follow-up from the owner

- Build it with AI-DLC and connect it to GitHub.
- Pull relevant decisions from `wheelname-aidlc-project` (see `carried-over-decisions.md`).
- Stack: let AI-DLC decide.
