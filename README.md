# LearnSeek

Search the whole internet for educational videos. One search covers YouTube, TikTok, Reddit, X, Instagram, Vimeo, Khan Academy and the wider web, then ranks results by how well they teach the exact concept.

## Features
- Ask a concept or a real question, typos included (AI fixes spelling and writes better search terms)
- Results from many sites in one grid, duplicates merged
- AI ranking with a one-line "best for" note per video, and off-topic or text-only results removed
- Filters: length (short, 5–20 min, detailed), level, style (animated, whiteboard, lecture, demo), exam prep, hidden gems (YouTube channels under 100K subscribers), and site
- Sort by best match, shortest, or most viewed
- Play YouTube, TikTok, Vimeo and Instagram videos without leaving the page
- Save videos and see recent searches (stored in the browser only, no accounts)
- Safe search on every source; results cached at the edge for a day so repeat searches cost nothing

## Main search: Google Programmable Search (no limits)
Search runs through Google's free Programmable Search Element in each visitor's browser, so there is no per-search
cost or daily cap on our side. Results link straight to each site; YouTube, TikTok, Vimeo and Instagram can also play
inside LearnSeek. The free version shows Google ads with results.

Create the engine at https://programmablesearchengine.google.com and add these sites:
```
www.youtube.com/watch*
www.youtube.com/shorts/*
www.tiktok.com/@*/video/*
www.reddit.com/r/*/comments/*
x.com/*/status/*
www.instagram.com/reel/*
vimeo.com/[0-9]*
www.khanacademy.org/*/v/*
www.ted.com/talks/*
```
Turn on SafeSearch and Image thumbnails, then put the engine ID in `NEXT_PUBLIC_GOOGLE_CSE_ID` (the LearnSeek engine, 26955754786234212, is built in).

Filters (Where, Quick, Detailed, Beginner, Advanced, Animated, Whiteboard, Lecture, Demo, Exam prep) add words or a
`site:` limit to the search, so results lean toward what's picked.

## Older search (optional, has limits)
`/api/search?q=` → AI plan (fix typos, 2–3 search phrases) → YouTube Data API + Serper (Google video tab, `site:tiktok.com`, `site:reddit.com`) in parallel → merge and dedupe → AI ranks and labels (keyword rules if AI is off) → cached response.

Each fresh search uses about 102 YouTube quota units (10,000 free per day) and 4 Serper credits.

## Run locally
```
npm install
cp .env.example .env.local   # add keys, or leave empty for sample results
npm run dev
```

## Deploy
Import the repo in Vercel and add the three environment variables.
