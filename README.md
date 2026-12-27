# LearnSeek

A search engine for educational videos. Live at https://learnseek.vercel.app

## Two searches, kept separate
- **Lessons, no ads:** LearnSeek's own library of YouTube lessons from hand-picked teaching channels, searched with
  Postgres full-text search. Exact length filters, level, style, exam prep and hidden gems (channels under 100K subscribers).
- **All sites:** Google Programmable Search across YouTube, TikTok, Reddit, X, Instagram, Vimeo, Khan Academy and TED.
  Google may show ads here. If the library is empty or down, the site uses this search alone.

## Study tools
- **Study list:** paste notes or a syllabus and get a checklist of topics. Runs in the browser; notes are never uploaded.
- **Sharing:** a shared list of saved videos is written into the link itself, so there is nothing to store. Links are
  checked when opened, and anything that isn't an https link to a known video site is dropped.

## How the library stays fresh
`vercel.json` opens `/api/sync` once a day. That starts the Supabase function in `supabase/functions/learnseek-sync`, which:
1. looks up new channels and checks the name matches, 2. refreshes details older than 20 days and removes videos YouTube
no longer returns, 3. adds new uploads, 4. keeps filling in older videos, up to 60,000.

It uses the official YouTube Data API and stays under the free daily limit. A run can start at most every 10 minutes.

## Set up
1. Run `supabase/learnseek.sql` on the Supabase project.
2. Deploy `supabase/functions/learnseek-sync` with JWT checking off, and add the secret `YOUTUBE_API_KEY`.
3. Import the repo in Vercel. Optional settings are in `.env.example`.

## Run locally
```
npm install
npm run dev
```
