# Travel video platform: phase 1 report and plan

16 December 2026. Branch `feature/worldwide-reels`. Nothing here is live until the branch is merged into `main`.

## How it works now

```mermaid
flowchart LR
  S[GitHub schedule, 3 a day] --> A[agent.js]
  H[(Post history)] <--> A
  P[packages.js: our packages] --> A
  W[worldwide.js: country, theme, format] --> A
  A --> C[Claude: research and captions]
  C --> F[reel.js: AI-checked footage]
  M[music.js: licensed track by mood] --> R[Render, cut on the beat]
  F --> R --> Q[quality.js: repeats and video faults]
  Q --> O[Facebook, Instagram, YouTube Shorts; image to X]
```

There is no database. The history is a JSON file in the GitHub Actions cache; new entries also record the music, mood, opening lines, worldwide plan and post ids. Old entries still work.

## Gap analysis

| # | Area | Before | Phase 1 | Still missing |
|---|---|---|---|---|
| 2 | Music | 3 tracks in turn | New licensed track per Reel, by mood, with history and credits | Lowering under a voice (needs voice-over) |
| 3 | Worldwide destinations | Our packages only | Country rotation across 12 regions and 15 themes | Nothing planned |
| 4 | Variations | Day-by-day only | 10 more formats, repeat detection | Comparing whole videos by picture |
| 5 | Inspiration | None | Original lines, in their own format | Nothing planned |
| 6 | Effects | Beat cuts, zooms, animated text, grading | Unchanged | Maps and routes, parallax |
| 7 | Voice-over, languages | None | None | Phase 2 |
| 8, 14 | Dashboard, preview, editing | Run summaries on GitHub | None | Phase 3 |
| 9 | Platform sizes | 9:16 video, 4:5 image | Unchanged | 16:9, 4:5 and 1:1 video; TikTok, Pinterest |
| 10 | Global reach | Indian evening | One slot for Europe and the Americas | Times chosen from audience data |
| 11 | Calendar | None | `node calendar.js` | Editing it (phase 3) |
| 12 | Automation | Steps 5-14 for packages | Steps 1-14 for the world too | Steps 15-16 (phase 2) |
| 15 | Learning from results | None | Post ids saved, ready for it | Phase 2 |
| 16 | Multi-tenant, API | None | None | Phase 3, in Adisy.VideoStudio |
| 17, 18 | Safety and tests | Price and fact checks | Video and repeat checks, 21 tests, CI job | Grows with each phase |

## Next phases

1. **Phase 2, automatic improvement:** read views, reach and watch time each day and favour what works while keeping the rotation; voice-over and subtitles in Telugu, Hindi and English; animated route maps; 16:9 and 4:5 versions.
2. **Phase 3, Video Studio:** database, sign-in, dashboard, player, calendar editor, approvals, brands and API, in the Adisy.VideoStudio repository. Its own rules ask the owner to approve the scope and technology first.

## What is needed from the owner

| For | Needed |
|---|---|
| Results from Instagram and Facebook | A new Meta token that also has `instagram_manage_insights` and `read_insights` |
| Voice-over | A text-to-speech account and its key as a GitHub secret. It must cover Telugu and allow commercial use |
| TikTok, Pinterest | Business accounts and approved developer apps |
| Dashboard | A choice of hosting and database |

## Cost

Music is free. The worldwide post adds one daily run with web research (up to 25 searches and 20 pages, and twice that if the first country is turned down), so it costs more than a package post, which does no research. Check the actual figure in the Anthropic Console after the first few runs, and set a monthly limit there.

## Tested

- 21 automated tests: rotation over a year, music licences and repeats, post rules, repeat detection, and faulty videos.
- Full dry runs of a worldwide and a package post, with real music, real Wikimedia photos and a real render, but **stand-in answers instead of Claude** and no Pixabay clips, because those keys are only on GitHub.
- Eight offline scenarios covering every post type, held posts, a refused Reel and no music site, with posting to stand-in Facebook, Instagram and YouTube servers.
- A dry run on GitHub with the real services (17 December 2026, Hakone in Japan): facts, captions and music were right, but three scenes did not match their labels. The strict second picture check was added after it.
- **Not tested:** the strict picture check with real Claude answers, and real posting.

## Known limits

- Openverse reports each track's licence; it does not guarantee it. YouTube may still flag a track automatically. The source link is saved with each post to answer a claim.
- The country list is fixed and leaves out places under broad travel warnings when it was written. Review it now and then.

## Going live

1. On GitHub, run **Daily social post** from this branch with kind *world destination* and *dry run* ticked. Check the video in the run's **post** artifact.
2. Merge into `main`. The third daily post then starts by itself.
