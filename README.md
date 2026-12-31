# Movie Night

Pick tonight's film together.

## About the project

Choosing a film for a movie night usually means twenty minutes of scrolling and "I don't mind, you pick".
**Movie Night** turns that into a quick, fair game:

1. Create a group for your friends, roommates or family, and share its invite code.
2. Everyone suggests a film, searched from a movie database so posters and details come along.
3. Everyone swipes through the suggestions: right for yes, left for no.
4. The app ranks the films by votes, and the winner is tonight's movie.

It is an Android app that also runs in the browser. Only the Android app has notifications.

## Try it

**Android app:** open the APK you received on your phone. If Android asks for it, allow installing apps from this source, then tap **Install**.

**In the browser:** https://seppedb.github.io/movie-night/ (in Chrome on Android, you can also install it with ⋮ → **Install app**)

Log in with this demo account. It is already a member of a group, so there is something to see:

| | |
|---|---|
| Email | `demo@movienight.app` |
| Password | `MovieNight-demo-2026` |

You can also create your own account with **Create an account** on the login screen.

### Screens

| Screen | What you can do |
|---|---|
| Login | Log in or create an account |
| Groups | See your groups. Tap **+** to start a group or join one with an invite code. |
| Group | See the suggested films, how far the voting is, and the winner. Tap the number of members to see who they are. Use **⋮** to invite friends or leave. |
| Suggest a film | Search for a film by title and tap it to suggest it (up to 3 per person) |
| Vote | Swipe right for yes and left for no, or use the buttons. You can stop and continue later. |
| Settings | Change your display name, turn notifications on or off (Android app only), or log out |

Whoever starts a group is its owner and has a crown. Only the owner can:

- start the voting (from 2 films), end it early, and start a new night after the result;
- rename or delete the group, and make a new invite code;
- remove any film (other members only their own), and tap a member to make them owner or remove them.

## Native feature: notifications

When the owner starts the voting, the other members get a notification on their phone, also when the app is closed. This only works in the Android app.

**Test it with one phone and a browser:**

1. On the phone, log in with the demo account.
2. In the [web app](https://seppedb.github.io/movie-night/), create a second account, start a group and suggest two films. **⋮ → Invite friends** shows the invite code.
3. On the phone, tap **+**, join with that code, and turn on notifications when the app asks.
4. Close the app on the phone.
5. In the web app, tap **Start voting**. The phone shows a notification; tap it to open the group and vote.

You can turn notifications on or off in **Settings**.

## The idea

### Target audience

- **Friend groups and roommates** who watch films together and can never agree on one.
- **Couples and families** who want a fair way to decide, without one person always picking.
- **Film clubs and student houses** that hold a regular movie night and want a quick way to choose.

Typical user: 18–35, watches through several streaming services, and plans the evening in a group chat. They want the decision to take two minutes, not twenty.

### Features

- Accounts: sign up, log in and stay logged in
- Groups with an invite code that you can share through other apps, such as WhatsApp
- Film search with posters, using the TMDB API
- Swipe voting that ends by itself after the last vote, with a winner and a ranking
- A notification on your phone when the voting starts
- Settings for your profile and notifications
- Offline: a banner tells you, and the groups you opened before stay readable
- Labels for screen readers and enough contrast

### Competitors

| App | What it does | How Movie Night differs |
|---|---|---|
| Group chat polls (WhatsApp, Messenger) | A quick poll in the chat | No film info or posters, someone has to type every option, and the result gets lost in the chat |
| Letterboxd | Film diary, ratings and lists | Built for logging and reviewing films, not for deciding what a group watches tonight |
| JustWatch | Shows where a film is streaming, plus watchlists | A personal watchlist; it doesn't help a group decide |
| Teleparty | Watch Netflix and others in sync with friends | Helps you watch together *after* you've picked; Movie Night is about the picking |

Movie Night fills the gap between these: a small, focused tool for the **decision** itself, made fair by letting everyone suggest and vote.

## How it was built

The app was made with the Augmented Delivery Framework (ADF): AI agents that each do one step, with a check by the developer in between.

- [`.github/agents/`](.github/agents/): the agents, for context, analysis, architecture, stories, development, code review, testing and documentation.
- [`.adf/project-context.md`](.adf/project-context.md): what the app does, and the rules for the code.
- [`.adf/architecture/`](.adf/architecture/): the design, with the reasons behind each decision.
- [`.adf/work-items/`](.adf/work-items/): the analysis, stories, development, review, test results and documentation of each part of the app.

The data is stored in a hosted [Supabase](https://supabase.com) database (PostgreSQL). Row Level Security makes sure you only see the groups you are a member of. The film search runs in a Supabase Edge Function, so the TMDB key stays secret.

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
3. In the Supabase dashboard, open the **SQL Editor** and run the files in [`supabase/`](supabase/) in order: `001_groups.sql`, `002_group_management.sql`, `003_movie_nights.sql`, `004_remove_suggestion.sql`, `005_start_voting.sql`, `006_votes.sql`, `007_winner.sql`, `008_end_voting.sql`, `009_new_night.sql`, `010_notifications.sql`, then `011_remove_push_device.sql`. They create the tables, security rules and functions.
4. Set up the film search:
   - Create a free [TMDB](https://www.themoviedb.org) account and copy the **API Read Access Token** from **Settings → API**.
   - In Supabase, open **Edge Functions → Secrets** and save the token as `TMDB_TOKEN`. Don't put it in `.env`.
   - Open **Edge Functions → Deploy a new function → Via Editor**, name it `search-films`, paste [`supabase/functions/search-films/index.ts`](supabase/functions/search-films/index.ts) and deploy it.
5. Start the app in the browser:
   ```sh
   npx expo start --web
   ```

### Android app

You need [Android Studio](https://developer.android.com/studio). These commands build the APK in `android/app/build/outputs/apk/release/`:

```sh
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
```

With your own Supabase project, notifications also need your own Expo project (its id goes in `app.json`) and Firebase project (`google-services.json`). Upload the Firebase service account key to Expo, and never commit it.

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
.adf/                 Analysis, architecture, stories and test results (ADF)
.github/agents/       The ADF agents
app/                  Screens (Expo Router: every file is a route)
  login.tsx           Login and sign-up
  (app)/              Screens that need a logged-in user
    (tabs)/index.tsx         Groups
    (tabs)/settings.tsx      Settings
    group/[id].tsx           One group: films, voting, winner
    group/[id]/members.tsx   The members of a group
    group/[id]/suggest.tsx   Find and suggest a film
    group/[id]/vote.tsx      Vote yes or no on the films
src/
  components/         Reusable UI (buttons, inputs, text, …)
  hooks/              Logic that screens share
  services/           Everything that talks to Supabase, notifications and storage
  state/              Zustand stores for the logged-in user and the connection
  types/, utils/      Types and small helpers
  theme.ts            Colours, fonts and spacing
__tests__/            Tests of the screens and the setup; other tests are next to the code
cypress/              Browser tests (end-to-end)
public/               Files for the web version only
supabase/             SQL to set up the database, and the film search function
```
