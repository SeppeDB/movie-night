# Movie Night

Pick tonight's film together.

**Live app:** https://seppedb.github.io/movie-night/

## About the project

Choosing a film for a movie night usually means twenty minutes of scrolling and "I don't mind, you pick".
**Movie Night** turns that into a quick, fair game:

1. Create a group for your friends, roommates or family, and share its invite code.
2. Everyone suggests a film, searched from a movie database so posters and details come along.
3. Everyone swipes through the suggestions: right for yes, left for no.
4. The app ranks the films by votes, and the winner is tonight's movie.

It is a Progressive Web App (PWA) built for Android: open it in Chrome and install it on your home screen. It then runs full screen like a native app.

## Live app and demo login

**Public link:** https://seppedb.github.io/movie-night/

Log in with this demo account. It is already a member of a group, so there is something to see:

| | |
|---|---|
| Email | `demo@movienight.app` |
| Password | `MovieNight-demo-2026` |

You can also create your own account with **Create an account** on the login screen.

**Install it as an app (Android, Chrome):** open the link, tap the menu ⋮ → **Install app**.

### Screens

| Screen | URL | What you can do |
|---|---|---|
| Login | `/login` | Log in or create an account |
| Groups | `/` | See your groups. Tap **+** to start a group or join one with an invite code. |
| Group | `/group/<id>` | See the films for the next movie night and the members; the owner has a crown. Remove a film you suggested with the bin icon; the owner can remove any film. From 2 films, the owner can start the voting; the page then shows how many members are done, and the winner once everyone has voted. The owner can also end the voting early, and starts a new night after the result. Use **⋮** to invite friends or leave. The owner can also rename or delete the group, and tap a member to make them owner or remove them. |
| Suggest a film | `/group/<id>/suggest` | Search for a film by title and tap it to add it to the group's list (up to 3 per person) |
| Vote | `/group/<id>/vote` | Say yes or no to one film at a time: swipe right for yes and left for no, or use the buttons. You can stop and continue later. The last missing vote shows the winner. |
| Profile | `/profile` | Change your display name or log out |

Switch between *Groups* and *Profile* with the tab bar at the bottom.

The data is stored in a hosted [Supabase](https://supabase.com) database (PostgreSQL). Row Level Security makes sure you only see the groups you are a member of.

## The idea

### Target audience

- **Friend groups and roommates** who watch films together and can never agree on one.
- **Couples and families** who want a fair way to decide, without one person always picking.
- **Film clubs and student houses** that hold a regular movie night and want a quick way to choose.

Typical user: 18–35, watches through several streaming services, and plans the evening in a group chat. They want the decision to take two minutes, not twenty.

### Roadmap

- [x] Login and sign-up (Supabase Auth)
- [x] Installable PWA: manifest, icons, service worker with offline fallback
- [x] Automatic deployment to GitHub Pages
- [x] Groups: create a group, join it with an invite code, see the members, leave
- [x] Group management: owner role, rename, delete, new invite code, transfer ownership, remove members
- [x] Profile: change your display name
- [x] Android-style layout: bottom tab bar, floating + button, menus and the share sheet for invites
- [x] Movie search through the TMDB API, via a Supabase Edge Function so the API key stays secret
- [x] Movie nights: each group runs one night at a time (suggesting → voting → results)
- [x] Suggest films for the current night, with poster and year, and remove them again
- [x] Swipe voting: one card per film, swipe right for yes and left for no
- [x] Results: the winner, and the other films ranked by votes
- [x] Start a new night after the result
- [ ] Live updates with Supabase Realtime, e.g. "waiting for 2 others"
- [ ] Extras: history of past nights, a movie details page, a share link to join a group

### Competitors

| App | What it does | How Movie Night differs |
|---|---|---|
| Group chat polls (WhatsApp, Messenger) | A quick poll in the chat | No film info or posters, someone has to type every option, and the result gets lost in the chat |
| Letterboxd | Film diary, ratings and lists | Built for logging and reviewing films, not for deciding what a group watches tonight |
| JustWatch | Shows where a film is streaming, plus watchlists | A personal watchlist; it doesn't help a group decide |
| Teleparty | Watch Netflix and others in sync with friends | Helps you watch together *after* you've picked; Movie Night is about the picking |

Movie Night fills the gap between these: a small, focused tool for the **decision** itself, made fair by letting everyone suggest and vote.

## Getting started

### Prerequisites

- Node.js 24 (LTS)
- A free [Supabase](https://supabase.com) project

### Installation

1. Clone the repository and install the dependencies:
   ```sh
   git clone https://github.com/SeppeDB/movie-night.git
   cd movie-night
   npm install
   ```
2. Create a `.env` file in the project root with your Supabase project URL and publishable (anon) key:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-publishable-key
   ```
3. In the Supabase dashboard, open the **SQL Editor** and run the files in [`supabase/`](supabase/) in order: `001_groups.sql`, `002_group_management.sql`, `003_movie_nights.sql`, `004_remove_suggestion.sql`, `005_start_voting.sql`, `006_votes.sql`, `007_winner.sql`, `008_end_voting.sql`, then `009_new_night.sql`. They create the tables, security rules and functions.
4. Set up the film search:
   - Create a free [TMDB](https://www.themoviedb.org) account and copy the **API Read Access Token** from **Settings → API**.
   - In Supabase, open **Edge Functions → Secrets** and save the token as `TMDB_TOKEN`. Don't put it in `.env`.
   - Open **Edge Functions → Deploy a new function → Via Editor**, name it `search-films`, paste [`supabase/functions/search-films/index.ts`](supabase/functions/search-films/index.ts) and deploy it.
5. Start the app in the browser:
   ```sh
   npx expo start --web
   ```

### Tests

| Command | What it does |
|---|---|
| `npm test` | Unit and component tests (Jest) |
| `npm run e2e` | Builds the web version and clicks through it in a browser (Cypress) |

The browser tests need two accounts that are only used for testing. Create them in the app itself, with a name of at most 34 characters. Copy `cypress.env.example.json` to `cypress.env.json` and fill in their email addresses and passwords. Git ignores that file.

To watch the tests, run `npm run e2e:web` in one terminal and `npm run cypress:open` in another.

### Deployment

Every push to `main` builds the web version (`npx expo export --platform web`) and publishes it to GitHub Pages. See [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).
The two Supabase values are stored as repository variables under **Settings → Secrets and variables → Actions**.

## Project structure

```
app/                  Screens (Expo Router: every file is a route)
  login.tsx           Login and sign-up
  (app)/              Screens that need a logged-in user
    (tabs)/           Screens with the bottom tab bar
      index.tsx       Groups: list, create and join groups
      profile.tsx     Profile: display name and log out
    group/[id].tsx    One group: members, invite, leave
    group/[id]/suggest.tsx  Find and suggest a film
    group/[id]/vote.tsx     Vote yes or no on the films
  +html.tsx           HTML template: PWA manifest, icons, service worker
src/
  components/         Reusable UI (buttons, inputs, text, …)
  services/           Supabase calls (auth, groups, films)
  state/              Zustand store for the logged-in user
  theme.ts            Colours, fonts and spacing
cypress/              Browser tests (end-to-end)
public/
  manifest.json       PWA manifest
  sw.js               Service worker (offline caching)
supabase/             SQL to set up the database
```
