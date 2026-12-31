# Documentation — movie-nights

Choosing a film together: suggesting, voting, the winner and the notification. Written from `development-summary.md` and `test-results.md` on 2026-12-31. This is not a release approval.

## How a night works

```mermaid
flowchart LR
  A[Suggesting] -->|Owner starts the voting, from 2 films| B[Voting]
  B -->|Last missing vote, or the owner ends it| C[Result]
  C -->|Owner starts a new night| A
```

| Part | Rules | Story |
| --- | --- | --- |
| Suggesting | Search TMDB by title. Up to 3 films per person, every film once | Story_015, Story_016 |
| Removing a film | Members their own films, the owner any film, until the voting starts | Story_026 |
| Starting the voting | Only the owner, from 2 films. The list is closed after that | Story_017 |
| Voting | Yes or no per film, by swiping or with the buttons. You can stop and continue later | Story_018, Story_022 |
| Result | The film with the most yes votes. A tie is decided at random, once, so everyone sees the same winner. Without any yes vote there is no winner | Story_019 |
| Ending early | Only the owner. Only the votes given so far count | Story_020 |
| New night | Only the owner, after the result. The list starts empty | Story_021 |
| Notification | The other members get one on their phone when the voting starts. Tapping it opens the group | Story_023, Story_024 |

How each member voted is never shown, only how many members have finished.

## Good to know

- **Rules** are enforced in the database (`supabase/003` to `009`), not only in the app.
- **TMDB:** the film search goes through the Edge Function `search-films`. The token is a Supabase secret (`TMDB_TOKEN`) and isn't in the app.
- **Notifications:** sent by the database through Expo and Firebase. They only work in the Android app, not in Expo Go or the browser. If sending fails, the voting still starts.
- **Old phones:** a phone that hasn't opened the app for 60 days is taken off the list for notifications.
- **Running `006_votes.sql` again** undoes the automatic end of the voting. Run `007_winner.sql` after it.

## Known limits

- A vote can't be changed (Story_027 is not planned).
- When the last member who still had to vote leaves the group, the voting doesn't end by itself. The owner can end it (Story_028 is not planned).
- Starting a new night deletes the old one, with its films, votes and result. There is no history.
- Screens don't update live. You see the latest state when you open the group, return to the app or refresh.
- Someone who left the group can't remove their films, but their films stay in the list.
- In the browser, the keyboard focus is lost after every vote (R-50).

## Still to check

On a phone: swiping over a long description, voting with a bad connection, a notification after airplane mode, and TalkBack (M-44, M-49, M-51, M-56, M-58, M-63, M-68, M-72, M-85, M-86). They are part of the device test run at the top of `TODO.md`.
