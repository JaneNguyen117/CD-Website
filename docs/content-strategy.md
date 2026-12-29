# CommsDock content strategy

## Positioning

Independent voice engineering for businesses, MSPs and telco teams. One engineer follows a call across the phone system, network and software, from the first conversation through handover.

For business owners and operations leads, start with what callers experience and what staff have to do next. For MSPs, integrators and carriers, describe the specialist task, the teams involved and how to verify the handover. Use Australian English and explain technical terms when they first affect a decision.

## Proposed field notes

These are editorial ideas for review. The existing PBX to API note is already available under Notes.

| Service | Buyer question | Useful material to include | Where to go next |
| --- | --- | --- | --- |
| PBX and contact centres | How can we test the main number before cutover? | A blank call test sheet for open, busy and closed routes, with an owner for each check | Migration project and PBX walkthrough |
| Networks and cloud | Why does a service stop accepting traffic on the backup link? | A two-link example showing the source address seen at the destination and how to verify it | Static egress project and network walkthrough |
| Voice software | How do we avoid duplicate callback tasks? | One fictional missed call, two deliveries of the same event and one CRM task | Existing PBX to API note and CRM walkthrough |
| Voice AI | What should happen when a caller asks for a person? | A sample handoff transcript and a checklist for unavailable destinations | Voice AI review and transfer walkthrough |

## Publishing and evaluation

Write each note around one decision. Give the reader a way to check the result, show a failure case and link to the relevant service. Use illustrative inputs for demonstrations. Only describe project outcomes supported by records cleared for publication.

Publish notes as MDX under `src/pages/notes/` and add the metadata to `src/content/notes.ts`. Check the homepage feature, feed, sitemap, entry links and mobile reading layout. Extend the route list in the discoverability tests for each new article.

Use recurring questions from enquiries to select the next topic. If analytics are introduced later, review visits from notes to service pages and enquiry starts separately. Opening a draft does not establish that an enquiry was sent.
