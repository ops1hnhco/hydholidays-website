// Daily social media agent for Hyderabad Holidays Co.
// Two posts a day, each about one of our own packages with its price from the website: one international, one
// domestic, every package in turn (packages.js). Claude writes captions for each platform from that package's
// page; nothing is posted if a price in them is not on the page. The video is a day-by-day Reel made from real
// clips of the places (reel.js), and the image's design changes every post (styles.js). Posts Reels to Facebook
// and Instagram, a Short to YouTube, and the image to X.
// KIND="world destination" is about anywhere in the world: worldwide.js plans the country, theme and format.
// With BRIEF set, or KIND="travel news", it researches the web for a post instead. Every Reel gets its own
// licensed music (music.js), and repeats and faulty videos are caught before posting (quality.js).
// Run by .github/workflows/social-post.yml. Credentials come from environment variables
// (see marketing/README.md). A platform without credentials is skipped. With OFFER set (an offer
// approved on WhatsApp, see whatsapp.js), it posts that offer instead of researching a topic.
//
//   node agent.js --dry-run                            research and write, post nothing
//   PACKAGE="Kerala" node agent.js                     choose the package instead of its turn
//   BRIEF="Winter trips from Hyderabad" node agent.js  research a post about this instead
//   KIND="travel news" node agent.js                   choose the kind instead of today's turn
//   STYLE=postcard node agent.js                       choose the design instead of its turn
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import sharp from 'sharp';
import { TwitterApi } from 'twitter-api-v2';
import { z } from 'zod';
import { NOT_OFFERED_NOTE, OFFER_GUIDE, offerBrief, readOffer } from './offer.js';
import { hasKey, searchPhotos } from './media.js';
import { PACKAGE_GUIDE, checkPost, nextPackages, packageBrief } from './packages.js';
import { MOODS, chooseMusic } from './music.js';
import { checkVideo, hooksOf, repeats } from './quality.js';
import { FORMATS, WORLD_KIND, WORLD_WRITE_GUIDE, checkWorldPost, nextWorldPlan, worldGuide } from './worldwide.js';
import { MAX_SCENES, findConfirmedFootage, findFootage, renderReel } from './reel.js';
import { lookName, nextLook, stillImage } from './styles.js';

const env = (k, d) => (process.env[k] || d);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = env('SITE_URL', 'https://www.hydholidays.com').replace(/\/$/, '');
const GRAPH = `https://graph.facebook.com/${env('GRAPH_API_VERSION', 'v23.0')}`;
const HISTORY_FILE = env('HISTORY_FILE', path.join(HERE, '.state', 'history.json'));
const OUT_DIR = path.join(HERE, 'out');
const MODEL = env('CLAUDE_MODEL', 'claude-sonnet-5-5');
const WHATSAPP = '+91 70750 40406';
const DRY_RUN = process.argv.includes('--dry-run') || env('POST_DRY_RUN') === '1';
const X_LINK_LEN = 23; // X counts every link as 23 characters

const KINDS = ['domestic package', 'international package', 'travel news', WORLD_KIND];
// The workflow names the kind for each of the day's two posts; run by hand, it is by the time of day (IST).
const kindFor = now => KINDS[new Date(now.getTime() + 5.5 * 3600e3).getUTCHours() < 16 ? 1 : 0];

const KIND_GUIDE = {
  'domestic package': `A holiday idea in India that we can arrange from Hyderabad: a destination that is in season in the coming weeks, a suggested length (for example 4 nights / 5 days), the route and 3-5 highlights. Check the season, weather and highlights. Do not give a price; we quote every trip on request.`,
  'international package': `A holiday idea abroad that suits Indian travellers now: a destination that is in season, a suggested length, the route and 3-5 highlights. Do not give a price; we quote every trip on request.`,
  [WORLD_KIND]: `A place anywhere in the world that is worth travelling to, with 3-6 confirmed highlights that can be filmed. Check current official travel advice and choose another place if it warns against going. Do not give a price.`,
  'travel news': `Important, recent news that affects Indian travellers: travel advisories, destination openings or closures, new attractions, festivals and events, and entry fees at sights. From the last few weeks only, confirmed by official sources or established news outlets. Explain what it means for the traveller.`,
};

// ---- Memory: what was posted before ----

function loadHistory() {
  try { return JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8')); } catch { return []; }
}
function saveHistory(list) {
  fs.mkdirSync(path.dirname(HISTORY_FILE), { recursive: true });
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(list.slice(-2000), null, 1));
}

// ---- Research and writing ----

const ABOUT = `Hyderabad Holidays Co. is a travel agency in Hyderabad, India. It plans holidays in India and abroad and books hotels and transfers. Its followers are mostly Indian travellers, many from Hyderabad and Telangana. Enquiries: WhatsApp ${WHATSAPP} or ${SITE}.`;

const RESEARCH_SYSTEM = `You are the social media manager for Hyderabad Holidays Co. ${ABOUT}

Every day you choose and research one post that goes live on Facebook, Instagram, X and YouTube without anyone checking it first. You are told which kind of post today is. Your job in this step is to choose the topic and gather the facts for it.

Choosing:
- Think about the time of year in India: school holidays, festive and long-weekend travel, and which places are in season.
- Do not repeat a destination or story from the last 30 days.

Researching:
- Use web search to find candidates, then open the pages with web fetch and read them. A headline or search snippet alone does not confirm anything.
- Prefer official sources (governments, tourism boards, the attractions themselves) and established news outlets.
- Do not state anything as fact unless a page you read supports it. Leave out details you could not confirm.
- If a story cannot be confirmed, pick a different topic of today's kind that can be. A smaller confirmed story beats a bigger unconfirmed one.
- Never invent prices, discounts or offers of our own.
- Your tools are limited: about 25 searches and 20 page fetches in all. Spend them on confirming, not on surveying: shortlist two or three candidates from the search results, then open the official source for the most promising one first. Once one topic is confirmed, stop searching and write the brief.
${NOT_OFFERED_NOTE}

Finish with a brief for the writer:
STATUS: READY if every fact below is confirmed from a page you read; otherwise NOT READY, with the reason
KIND: one of ${KINDS.join(', ')}
TOPIC: a few words
ANGLE: why this matters to our followers now
FACTS: the confirmed facts to use, each with its source URL
CAUTIONS: anything readers must check themselves, such as rules that change often`;

const WRITE_SYSTEM = `You write social media posts for Hyderabad Holidays Co. ${ABOUT}

You get a researched brief. Write today's post from it. If the brief is not marked READY, or it calls any fact you need unconfirmed, set ready to false; that post will not be published. Posts go live without review, so use only the facts in the brief, and never add prices, offers or claims of your own. If the brief mentions rules that change, say readers should check the latest before travelling.

By kind:
- Domestic or international package: present it as a trip we can plan and customise from Hyderabad, and invite readers to ask for a quote. No prices, except for our own packages and offers (below).
- Travel news: explain plainly what changed and what travellers should do, then offer our help.

Voice: warm, clear and helpful, like a knowledgeable local travel agent. Plain Indian English. At most two or three emojis per post. No clickbait, no ALL CAPS, no urgency claims. End by inviting readers to plan the trip with us.

The first line is the only part people see before they decide to keep reading, so open every caption with a hook of at most 12 words: a question to the reader, a surprising fact from the brief, or what changes for them. Never start with our company name or "Good news".

Platforms:
- Facebook: 60-120 words. Our website link is added after your text.
- Instagram: 60-120 words, then 6-10 relevant hashtags on their own line. Links are not clickable there, so ask readers to WhatsApp ${WHATSAPP} or tap the link in our bio.
- X: at most 230 characters including emojis and hashtags, without any link (our link is added after it).
- YouTube Short: a title of at most 80 characters (no hashtags; "#Shorts" is added), and a description of 60-150 words that ends with 3-5 hashtags. Our website and WhatsApp details are added after the description.
Write each platform's text separately so they do not read as copies.

X gets a still image with your card text. Card text: a 2-4 word kicker, a headline of at most 60 characters carrying the main point, and a supporting line of at most 90 characters (or empty).

photo_queries are 3 stock searches of 1-3 words each, used for the image's photo and the Reel's opening shot: beautiful, recognisable views of the place the post is about, from most specific to more general but always the same place, e.g. ["Rann of Kutch", "Kutch", "Gujarat"] or ["Halong Bay", "Hanoi", "Vietnam"]. The photo library only returns photos tagged with every word, so keep searches short, use the most common spelling (including one-word forms like "Halong"), and end with the country or state on its own. Stock libraries know famous names better than local ones, so use the best-known landmark or region name. For news without one place, describe a fitting travel scene, e.g. ["mountain road trip", "beach sunset"]. Never ask for people's faces, flags or logos.

Facebook, Instagram and YouTube get a Reel of real video clips. It opens with "place" in big letters (the destination's everyday name, at most 25 characters), then shows your scenes, about 3 seconds each, with the label, place and detail over the clip, and ends with our contact details. Scenes:
- For a package or trip idea: one scene for each day of the plan, in order. label is "Day 1", "Day 2" and so on; place is that day's main sight or place in 1-4 words ("Munnar Tea Gardens", "Alleppey Houseboat"), only from the plan. Leave out days with nothing to see (departure, a long transfer). If there are more than ${MAX_SCENES}, group days ("Days 3-4") or keep the best ones.
- detail: what you do there, in at most 6 words, from the plan ("Shikara ride on Dal Lake"), not repeating place; empty if the plan says no more.
- For travel news: 3-5 scenes of what the post is about, with an empty label.
- query is a stock search for that scene, 1-2 words: its best-known place or sight by the most common name ("Munnar", "Alleppey", "Radhanagar beach").
Also give footage_queries: 5-8 wider stock searches of 1-3 words for footage of the same trip, from the state or country to its typical sights ("Kerala", "Kerala backwaters", "houseboat India", "tea plantation India", "Kathakali"). And place_words: 6-15 single words, one of which must be in a stock item's tags for it to be about this trip: every town, sight, region, state and country on the route, with other spellings and old names ("kerala", "munnar", "alleppey", "alappuzha", "kochi", "cochin", "thekkady", "periyar", "india").

mood is the kind of music that suits the post.

${WORLD_WRITE_GUIDE}

Our own packages: ${PACKAGE_GUIDE}

Our own offers: ${OFFER_GUIDE} Put the price, if any, in the card's subline. sources is empty.${NOT_OFFERED_NOTE}`;

const Post = z.object({
  ready: z.boolean().describe('true only if the brief is READY and every fact in the post is confirmed in it'),
  kind: z.enum(KINDS),
  topic: z.string().describe('What this post is about, in a few words'),
  mood: z.enum(MOODS),
  card: z.object({
    kicker: z.string(),
    headline: z.string(),
    subline: z.string(),
  }),
  photo_queries: z.array(z.string()),
  place: z.string(),
  place_words: z.array(z.string()),
  footage_queries: z.array(z.string()),
  scenes: z.array(z.object({ label: z.string(), place: z.string(), detail: z.string(), query: z.string() })),
  facebook: z.string(),
  instagram: z.string(),
  x: z.string(),
  youtube: z.object({ title: z.string(), description: z.string() }),
  sources: z.array(z.string()).describe('Source URLs from the brief that the post relies on'),
});

const textOf = msg => msg.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();

function checkStop(res, step) {
  if (res.stop_reason === 'refusal') throw new Error(`Claude declined the ${step} step: ${res.stop_details?.explanation || 'no reason given'}`);
  if (res.stop_reason === 'max_tokens') throw new Error(`Claude ran out of tokens in the ${step} step`);
}

async function research(client, now, history, plan = null) {
  const recent = history.filter(h => h.topic).slice(-30).map(h => `- ${h.date}: ${h.kind}, ${h.topic}`).join('\n') || '- nothing yet, this is the first post';
  const brief = env('BRIEF');
  const kind = env('KIND', kindFor(now));
  const messages = [{
    role: 'user',
    content: `Today is ${now.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'full' })}.

Today's kind of post: ${kind}
${plan ? worldGuide(plan) : KIND_GUIDE[kind]}

Recent posts, oldest first:
${recent}
${brief ? `\nThe owner's brief for today, which takes priority: ${brief}\n` : ''}
Choose and research today's post.`,
  }];
  // Web search runs on Anthropic's side; a long search can pause the turn, so resume it.
  for (let i = 0; i < 8; i++) {
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium' },
      system: RESEARCH_SYSTEM,
      tools: [
        {
          // The blog's research ran out of the old limits (20 searches, 10 fetches) on 3 and 4 December 2026.
          type: 'web_search_20260209', name: 'web_search', max_uses: 25,
          user_location: { type: 'approximate', city: 'Hyderabad', region: 'Telangana', country: 'IN', timezone: 'Asia/Kolkata' },
        },
        // Smaller pages per fetch keep the cost of the extra fetches about the same.
        { type: 'web_fetch_20260209', name: 'web_fetch', max_uses: 20, max_content_tokens: 12000 },
      ],
      messages,
    });
    checkStop(res, 'research');
    if (res.stop_reason !== 'pause_turn') {
      const text = textOf(res);
      if (!text) throw new Error('Research step returned no brief');
      return text;
    }
    messages.push({ role: 'assistant', content: res.content });
  }
  throw new Error('Research step did not finish after 8 continuations');
}

async function write(client, brief, problems = []) {
  const res = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'medium', format: betaZodOutputFormat(Post) },
    system: WRITE_SYSTEM,
    messages: [{ role: 'user', content: `Brief:\n\n${brief}${problems.length ? `\n\nAn earlier version of this post had these problems; avoid them:\n- ${problems.join('\n- ')}` : ''}` }],
  });
  checkStop(res, 'writing');
  if (!res.parsed_output) throw new Error(`Claude returned no post (stop reason: ${res.stop_reason})`);
  return res.parsed_output;
}

// ---- Photo ----

// A photo of the post's subject for the still image (searches: media.js). Stock searches often return
// look-alikes (Death Valley for the Rann of Kutch), so Claude looks at the candidates and only accepts one
// that really shows the place. It tries the writer's searches from most specific to most general, skips
// photos used lately, and falls back to a plain pattern if nothing fits.
const PhotoChoice = z.object({
  reason: z.string().describe('One sentence on why this photo, or why none fits'),
  photo: z.number().int().describe('The number of the chosen photo, or 0 if none of them fits'),
});

async function choosePhoto(client, post, candidates) {
  const shown = [], content = [];
  for (const c of candidates) {
    const r = await fetch(c.preview).catch(err => ({ ok: false, status: err.message }));
    if (!r.ok) { console.log(`  preview ${c.preview} failed: ${r.status}`); continue; }
    const jpg = await sharp(Buffer.from(await r.arrayBuffer())).resize(512, 512, { fit: 'inside' }).jpeg({ quality: 80 }).toBuffer();
    shown.push(c);
    content.push({ type: 'text', text: `Photo ${shown.length} (tags: ${c.tags || 'none'})` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: jpg.toString('base64') } });
  }
  if (!shown.length) return null;
  content.push({ type: 'text', text: `These are candidate background photos for a social media post by an Indian travel agency.
Post: ${post.topic}
Headline on the image: ${post.card.headline}

Pick the photo that best suits the post. If the post is about a particular place, the photo must clearly show that place (or, failing that, an unmistakable part of the same region): someone who knows it should recognise it. But if the post is about one particular site, event or attraction (a festival and its venue, a monument, a beach, a park), the photo must show that site itself or the scenery it is known for, e.g. the white salt desert or the tent city for Rann Utsav; another landmark elsewhere in the region (a palace in Mandvi for Rann Utsav) is not acceptable. A similar-looking place elsewhere is not acceptable, and neither is a photo whose tags name a different place. Judge by what the picture shows, not by its tags: tags often only say where a photo was taken. A close-up of an animal, bird, plant, food or object shows no place, even if its tags name the right one, so reject it unless the post is about that very thing. For general topics, any photo that fits the subject is fine. Prefer clear, attractive scenes without close-up faces, text, logos or flags. Answer 0 if none is right; we then use a plain design, which is far better than a misleading photo.` });
  const res = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    // medium, as for the Reel's scenes: at low it accepted a bird photo tagged "Kutch" for a Rann Utsav post (December 2026).
    output_config: { effort: 'medium', format: betaZodOutputFormat(PhotoChoice) },
    messages: [{ role: 'user', content }],
  });
  const n = res.parsed_output?.photo;
  console.log(`  ${shown.length} photos checked, Claude chose ${n || 'none'}: ${res.parsed_output?.reason || res.stop_reason}`);
  // Also in the run summary: GitHub's log viewer cuts this long step short, so these lines are often not visible there.
  if (env('GITHUB_STEP_SUMMARY')) fs.appendFileSync(env('GITHUB_STEP_SUMMARY'), `Photo check (${shown.length} candidates): ${n ? `chose ${shown[n - 1]?.url}` : 'none fits'}. ${res.parsed_output?.reason || res.stop_reason}\n\n`);
  return n >= 1 && n <= shown.length ? shown[n - 1] : null;
}

async function findPhoto(client, post, used) {
  if (!hasKey()) return null;
  for (const query of post.photo_queries.slice(0, 3)) {
    try {
      const found = (await searchPhotos(query)).filter(x => !used.has(x.id)).slice(0, 8);
      console.log(`Photo search "${query}": ${found.length} results`);
      const p = found.length ? await choosePhoto(client, post, found) : null;
      if (!p) { console.log(`Photo search "${query}": nothing that shows the subject`); continue; }
      const img = await fetch(p.image);
      if (!img.ok) throw new Error(`HTTP ${img.status}`);
      return { ...p, buffer: Buffer.from(await img.arrayBuffer()), query };
    } catch (err) {
      console.log(`Photo search "${query}" failed: ${err.message}`);
    }
  }
  return null;
}

// ---- Music ----

// A new track for every Reel (music.js), or marketing/music.mp3 if there is nothing else.
async function pickMusic(mood, history) {
  const track = await chooseMusic({ mood, history, dir: OUT_DIR });
  if (track) return track;
  const one = path.join(HERE, 'music.mp3');
  return fs.existsSync(one) ? { id: 'local-music.mp3', file: one, title: 'music.mp3', creator: '', credit: '' } : null;
}

// ---- Publishing ----

async function graph(pathname, params) {
  const body = new FormData();
  for (const [k, v] of Object.entries(params)) {
    if (v instanceof Buffer) body.append(k, new Blob([v], { type: 'image/jpeg' }), 'post.jpg');
    else body.append(k, v);
  }
  const r = await fetch(`${GRAPH}/${pathname}`, { method: 'POST', body });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error?.message || `HTTP ${r.status}`);
  return j;
}

// FB_PAGE_ACCESS_TOKEN can be the system user token from Business Suite: it is swapped for
// the Page's own token here (Pages only accept posts made with a Page token).
let pageToken;
async function getPageToken() {
  if (pageToken) return pageToken;
  const given = env('FB_PAGE_ACCESS_TOKEN');
  const r = await (await fetch(`${GRAPH}/${env('FB_PAGE_ID')}?fields=access_token&access_token=${encodeURIComponent(given)}`)).json();
  if (r.error) throw new Error(`Facebook token check failed: ${r.error.message}`);
  return (pageToken = r.access_token || given);
}

// Send a video file to Meta's upload server (used for both Facebook and Instagram Reels).
async function uploadVideo(url, token, video) {
  const r = await fetch(url, { method: 'POST', headers: { Authorization: `OAuth ${token}`, offset: '0', file_size: String(video.length) }, body: video });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.success === false || j.error) throw new Error(j.error?.message || j.debug_info?.message || `video upload HTTP ${r.status}`);
}

// Instagram processes a Reel or image before it can be published; wait for that.
async function waitForInstagram(id, token, what) {
  for (let i = 0; i < 40; i++) {
    const s = await (await fetch(`${GRAPH}/${id}?fields=status_code&access_token=${encodeURIComponent(token)}`)).json();
    if (s.status_code === 'FINISHED') return;
    if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') throw new Error(`${what} processing failed (${s.status_code})`);
    await new Promise(r => setTimeout(r, 5000));
  }
  throw new Error(`${what} still processing after 3 minutes`);
}

async function postFacebookReel(text, videoFile) {
  const token = await getPageToken(), page = env('FB_PAGE_ID'), video = fs.readFileSync(videoFile);
  const { video_id, upload_url } = await graph(`${page}/video_reels`, { upload_phase: 'start', access_token: token });
  await uploadVideo(upload_url, token, video);
  await graph(`${page}/video_reels`, { upload_phase: 'finish', video_id, video_state: 'PUBLISHED', description: text, access_token: token });
  return `reel ${video_id}`;
}

async function postFacebookPhoto(text, image) {
  const j = await graph(`${env('FB_PAGE_ID')}/photos`, { source: image, message: text, access_token: await getPageToken() });
  return `photo ${j.post_id || j.id}`;
}

async function postInstagramReel(caption, videoFile) {
  const token = await getPageToken(), ig = env('IG_USER_ID'), video = fs.readFileSync(videoFile);
  const c = await graph(`${ig}/media`, { media_type: 'REELS', upload_type: 'resumable', caption, share_to_feed: 'true', thumb_offset: '2500', access_token: token });
  await uploadVideo(c.uri || `https://rupload.facebook.com/ig-api-upload/${GRAPH.split('/').pop()}/${c.id}`, token, video);
  await waitForInstagram(c.id, token, 'Instagram Reel');
  return `reel ${(await graph(`${ig}/media_publish`, { creation_id: c.id, access_token: token })).id}`;
}

// Instagram only takes an image URL. Upload the image to the Page as an unpublished
// photo and hand Instagram that photo's address.
async function postInstagramPhoto(caption, image) {
  const token = await getPageToken(), ig = env('IG_USER_ID');
  const { id: photoId } = await graph(`${env('FB_PAGE_ID')}/photos`, { source: image, published: 'false', access_token: token });
  const photo = await (await fetch(`${GRAPH}/${photoId}?fields=images&access_token=${encodeURIComponent(token)}`)).json();
  const imageUrl = photo.images?.[0]?.source;
  if (!imageUrl) throw new Error(photo.error?.message || 'Could not get an image URL for Instagram');
  const { id } = await graph(`${ig}/media`, { image_url: imageUrl, caption, access_token: token });
  await waitForInstagram(id, token, 'Instagram image');
  return `photo ${(await graph(`${ig}/media_publish`, { creation_id: id, access_token: token })).id}`;
}

// Reels reach far more people than photos, so post a Reel; if that fails, post the photo instead.
async function reelOrPhoto(reel, photo) {
  try { if (faults.length) throw new Error(`video check: ${faults.join('; ')}`); return await reel(); }
  catch (err) { return `${await photo()} (Reel failed: ${err.message})`; }
}

async function postX(text, image) {
  const client = new TwitterApi({
    appKey: env('X_API_KEY'), appSecret: env('X_API_SECRET'),
    accessToken: env('X_ACCESS_TOKEN'), accessSecret: env('X_ACCESS_SECRET'),
  });
  const mediaId = await client.v2.uploadMedia(image, { media_type: 'image/jpeg', media_category: 'tweet_image' });
  return (await client.v2.tweet({ text, media: { media_ids: [mediaId] } })).data.id;
}

// YouTube: swap the refresh token for an access token, then a resumable upload of the Short.
// Until Google approves the project's API audit, YouTube keeps API uploads private.
async function postYouTube({ title, description }, videoFile) {
  const auth = await (await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: env('YT_CLIENT_ID'), client_secret: env('YT_CLIENT_SECRET'), refresh_token: env('YT_REFRESH_TOKEN'), grant_type: 'refresh_token' }),
  })).json();
  if (!auth.access_token) throw new Error(`Google sign-in failed: ${auth.error_description || auth.error || 'no access token'}`);
  const video = fs.readFileSync(videoFile);
  const privacy = env('YT_PRIVACY', 'public');
  const start = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${auth.access_token}`, 'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(video.length),
    },
    body: JSON.stringify({
      snippet: { title, description, categoryId: '19' }, // 19 = Travel & Events
      status: { privacyStatus: privacy, selfDeclaredMadeForKids: false },
    }),
  });
  if (!start.ok) throw new Error(`YouTube upload refused: ${(await start.json()).error?.message || `HTTP ${start.status}`}`);
  const r = await fetch(start.headers.get('location'), { method: 'PUT', headers: { 'Content-Type': 'video/mp4' }, body: video });
  const j = await r.json();
  if (!r.ok || !j.id) throw new Error(j.error?.message || `HTTP ${r.status}`);
  const locked = j.status?.privacyStatus !== privacy ? `, ${j.status?.privacyStatus} until Google approves the API audit` : '';
  return `${j.id}, https://youtube.com/shorts/${j.id}${locked}`;
}

// Trim at a word boundary so text + space + link fits in 280 characters.
function fitX(text, link) {
  const max = 280 - X_LINK_LEN - 1;
  const chars = [...text]; // count emojis as one character, near enough for X
  if (chars.length <= max) return `${text} ${link}`;
  const cut = chars.slice(0, max - 1).join('');
  return `${cut.slice(0, cut.lastIndexOf(' ')).trimEnd()}… ${link}`;
}

// ---- Main ----

const now = new Date();
const history = loadHistory();
const client = new Anthropic();
// Nothing unconfirmed goes live: both the researcher and the writer must say the facts are confirmed.
// One retry with fresh research, then the day's post is held and the run fails so GitHub emails you.
const confirmed = b => (b.match(/STATUS\W*(NOT READY|READY)/i)?.[1] || '').toUpperCase() === 'READY';
// An approved offer is already confirmed by the owner, so it is written once without research.
const offer = readOffer(env('OFFER'));
const kind = env('KIND', kindFor(now));
if (!KINDS.includes(kind)) throw new Error(`Unknown KIND "${kind}". Options: ${KINDS.join(', ')}`);
let brief, post, pkg = null, plan = null, problems = [];
if (offer) {
  brief = offerBrief(offer);
  post = await write(client, brief);
} else if (env('PACKAGE') || (kind !== 'travel news' && kind !== WORLD_KIND && !env('BRIEF'))) {
  // The next package in turn. If its page is out of date (dates passed) or the post fails its checks twice,
  // it is skipped for a month and the next package is tried.
  for (const x of nextPackages(history, kind, now, env('PACKAGE'))) {
    pkg = x;
    brief = packageBrief(x, x.region === 'in' ? KINDS[0] : KINDS[1], now);
    problems = [];
    let sound = null; // a post whose only fault is wording like an earlier one's
    for (let attempt = 1; attempt <= 2; attempt++) {
      post = await write(client, brief, problems);
      problems = post.ready ? checkPost(post, x) : [];
      // Wording like an earlier post's is worth one rewrite, but never holds a package post.
      if (post.ready && !problems.length && attempt === 1 && (problems = repeats(post, history)).length) sound = post;
      if (!post.ready || !problems.length) break;
      console.log(`${x.name}: attempt ${attempt} has problems:\n- ${problems.join('\n- ')}`);
    }
    if (sound && (!post.ready || problems.length)) { post = sound; problems = []; }
    if (post.ready && !problems.length) break;
    console.log(`${x.name}: skipped, ${post.ready ? 'the post failed its checks' : 'the page has no current dates or prices'}`);
    history.push({ date: now.toISOString().slice(0, 10), package: x.page, skipped: true });
  }
} else if (kind === WORLD_KIND && !env('BRIEF')) {
  // If a country has no confirmed, safe story now, it rests for a while and the next one in turn is tried.
  for (let turn = 1; turn <= 2; turn++) {
    plan = nextWorldPlan(history, now);
    console.log(`Plan: ${plan.country} · ${plan.theme} · ${FORMATS[plan.format].name} · ${plan.mood} music`);
    brief = `${await research(client, now, history, plan)}\n\nFORMAT: ${FORMATS[plan.format].name}. ${FORMATS[plan.format].guide}\nCOUNTRY: ${plan.country}`;
    problems = [];
    for (let attempt = 1; confirmed(brief) && attempt <= 3; attempt++) {
      post = await write(client, brief, problems);
      problems = post.ready ? [...checkWorldPost(post, plan), ...repeats(post, history)] : [];
      if (!post.ready || !problems.length) break;
      console.log(`${plan.country}: attempt ${attempt} has problems:\n- ${problems.join('\n- ')}`);
    }
    if (confirmed(brief) && post?.ready && !problems.length) break;
    console.log(`${plan.country}: skipped, ${confirmed(brief) ? 'the post failed its checks' : 'the research was not confirmed'}`);
    history.push({ date: now.toISOString().slice(0, 10), world: plan, skipped: true });
    // Remembered even if nothing is posted today, or tomorrow's run would get stuck on the same countries.
    if (!DRY_RUN) saveHistory(history);
    post = null;
  }
} else {
  for (let attempt = 1; attempt <= 2; attempt++) {
    brief = await research(client, now, history);
    post = await write(client, brief);
    if (confirmed(brief) && post.ready) break;
    console.log(`Attempt ${attempt}: research not confirmed${attempt === 1 ? ', researching again' : ''}`);
  }
}
if (!post) throw new Error(`No ${kind} to post about`);
const unconfirmed = !(confirmed(brief) && post.ready) || problems.length > 0;
let held = unconfirmed;
console.log(`Today: ${post.kind} · ${post.topic}${pkg ? ` · ${pkg.page}, ${pkg.price}` : ''}${DRY_RUN ? ' · DRY RUN' : ''}${held ? ' · HELD, facts not confirmed' : ''}\n\n--- Brief ---\n${brief}`);

fs.mkdirSync(OUT_DIR, { recursive: true });
const used = new Set(history.slice(-20).flatMap(h => [h.photo, ...(h.media || [])]).filter(Boolean));
const photo = await findPhoto(client, post, used);
console.log(`Photo: ${photo ? `${photo.url} (search "${photo.query}")` : 'none that shows the subject, plain pattern'}`);
const scenes = await (plan ? findConfirmedFootage : findFootage)(client, MODEL, post, used, OUT_DIR);
const clips = scenes.flatMap(s => s.clips), stills = scenes.flatMap(s => s.photos);
console.log(`Reel:\n${scenes.map(s => `- ${s.title ? 'Title' : s.label || 'Scene'}: ${s.place} · ${[...s.clips.map(c => `clip ${c.url}`), ...s.photos.map(p => `photo ${p.url}`)].join(', ') || 'nothing that shows it'}`).join('\n')}`);
// A worldwide Reel is nothing without real pictures of the place.
const pictured = scenes.slice(1).filter(s => s.clips.length || s.photos.length).length;
if (plan && pictured < Math.min(3, scenes.length - 1)) { held = true; console.log(`Held: only ${pictured} of ${scenes.length - 1} scenes have a picture that shows the place`); }
const look = nextLook(history, now, env('STYLE', ''));
console.log(`Design: ${lookName(look)}`);
const image = await stillImage(post.card, photo, look);
fs.writeFileSync(path.join(OUT_DIR, 'post.jpg'), image);
const trip = pkg?.nights.match(/(\d+)N\/(\d+)D/);
const title = {
  big: post.place || post.topic, small: trip ? `${trip[1]} Nights / ${trip[2]} Days` : post.card.kicker,
  list: plan ? FORMATS[plan.format].heading || FORMATS[plan.format].name : 'Your plan',
  price: pkg || offer ? post.card.subline : '', cta: post.kind === 'travel news' || plan ? 'Read the caption' : 'Full plan in the caption',
};
const mood = plan?.mood || post.mood, music = await pickMusic(mood, history);
console.log(`Music: ${music ? `${music.title}${music.creator ? ` by ${music.creator}` : ''} (${mood})` : 'none'}`);
const video = await renderReel({ title, scenes, look, music: music?.file, dir: OUT_DIR, out: path.join(OUT_DIR, 'video.mp4') });
// A faulty video is never posted: Facebook and Instagram get the image instead, and YouTube is left out.
const faults = checkVideo(video);
console.log(`Video check: ${faults.length ? `NOT posted as a Reel:\n- ${faults.join('\n- ')}` : 'fine'}`);

const link = `${SITE}/${pkg ? pkg.page : ''}`;
const stock = clips.filter(c => !c.own), names = [...new Set(stock.map(c => c.credit).filter(Boolean))];
const photoCredits = [...new Set([photo, ...stills].filter(Boolean).map(p => p.credit))];
const credit = [names.length && `🎥 Video: ${names.join(', ')} on ${stock[0].site}`, photoCredits.length && `📷 ${photoCredits.join('; ')}`, music?.credit && `🎵 Music: ${music.credit}`]
  .filter(Boolean).map((c, i) => `${i ? '\n' : '\n\n'}${c}`).join('');
const out = {
  facebook: `${post.facebook.trim()}\n\n${link}${credit}`,
  instagram: `${post.instagram.trim()}${credit}`,
  x: fitX(post.x.trim(), link),
  youtube: {
    title: `${post.youtube.title.trim().slice(0, 90)} #Shorts`,
    description: `${post.youtube.description.trim()}\n\nPlan your trip with Hyderabad Holidays Co.\nWhatsApp ${WHATSAPP} · ${link}${credit}`,
  },
};
fs.writeFileSync(path.join(OUT_DIR, 'post.json'), JSON.stringify({ ...post, design: lookName(look), photo: photo && { url: photo.url, credit: photo.credit }, clips: clips.map(c => ({ url: c.url, credit: c.credit })), music: music && { title: music.title, creator: music.creator, source: music.source, licence: music.licence }, plan, faults, brief, final: out }, null, 2));

const platforms = [
  { name: 'Facebook', keys: ['FB_PAGE_ID', 'FB_PAGE_ACCESS_TOKEN'], text: out.facebook, run: () => reelOrPhoto(() => postFacebookReel(out.facebook, video), () => postFacebookPhoto(out.facebook, image)) },
  { name: 'Instagram', keys: ['IG_USER_ID', 'FB_PAGE_ID', 'FB_PAGE_ACCESS_TOKEN'], text: out.instagram, run: () => reelOrPhoto(() => postInstagramReel(out.instagram, video), () => postInstagramPhoto(out.instagram, image)) },
  { name: 'X', keys: ['X_API_KEY', 'X_API_SECRET', 'X_ACCESS_TOKEN', 'X_ACCESS_SECRET'], text: out.x, run: () => postX(out.x, image) },
  { name: 'YouTube', keys: ['YT_CLIENT_ID', 'YT_CLIENT_SECRET', 'YT_REFRESH_TOKEN'], text: `${out.youtube.title}\n\n${out.youtube.description}`, run: () => { if (faults.length) throw new Error(`video check: ${faults.join('; ')}`); return postYouTube(out.youtube, video); } },
];

// PLATFORMS="facebook,instagram" posts to those only (for re-running after one platform failed).
const only = env('PLATFORMS', '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);

const report = [], ids = {};
let failed = 0, posted = 0;
for (const p of platforms) {
  let status;
  if (held) status = 'held, not posted: the research could not confirm the facts, or the post failed its checks';
  else if (only.length && !only.includes(p.name.toLowerCase())) status = 'skipped, not selected for this run';
  else if (DRY_RUN) status = 'dry run, not posted';
  else if (p.keys.some(k => !env(k))) status = `skipped, missing ${p.keys.filter(k => !env(k)).join(', ')}`;
  else {
    try { ids[p.name.toLowerCase()] = await p.run(); status = `posted (id ${ids[p.name.toLowerCase()]})`; posted++; }
    catch (err) { failed++; status = `FAILED: ${err.message}`; }
  }
  console.log(`\n=== ${p.name}: ${status}\n${p.text}`);
  report.push(`### ${p.name}: ${status}\n\n${p.text.replace(/^/gm, '> ')}\n`);
}

if (posted) {
  history.push({ date: now.toISOString().slice(0, 10), kind: post.kind, topic: post.topic, sources: post.sources, photo: photo?.id, media: [...clips, ...stills].map(m => m.id), look, package: pkg?.page, mood, music: music && { id: music.id, creator: music.creator }, hooks: hooksOf(post), ids, ...(plan && { world: plan }) });
  saveHistory(history);
}
if (held && plan && !DRY_RUN) { // give the next country a turn tomorrow
  history.push({ date: now.toISOString().slice(0, 10), world: plan, skipped: true });
  saveHistory(history);
}
if (env('GITHUB_STEP_SUMMARY')) {
  fs.appendFileSync(env('GITHUB_STEP_SUMMARY'), [
    `## ${post.kind}: ${post.topic}${held ? ' (HELD: facts not confirmed, nothing posted)' : ''}`,
    `Video clips: ${clips.map(c => c.url).join(', ') || 'none, made from photos'}. Photo: ${photo ? `${photo.url} (${photo.credit})` : 'none, plain brand card'}. Design: ${lookName(look)}. Image and video: download the run's "post" artifact.`,
    `Music: ${music ? `${music.title} ${music.creator && `by ${music.creator}`} (${music.licence || 'our own file'}, ${music.source || ''})` : 'none'}. Video check: ${faults.join('; ') || 'fine'}.`,
    `Sources:\n${post.sources.map(s => `- ${s}`).join('\n') || '- none listed'}`,
    ...report,
    `<details><summary>Research brief</summary>\n\n${brief}\n\n</details>\n`,
  ].join('\n\n'));
}
// Shown as the run's annotation, so the reason is visible without opening the log.
if (held) console.log('::error title=Post held::The facts could not be confirmed or the post failed its checks, so nothing was posted. See the research brief in the run summary.');
if (failed || held) process.exit(1);
