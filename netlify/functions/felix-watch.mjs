// Scheduled every 10 minutes: when a Sunday service livestream has ended, ask Felix to edit it.
// Felix (on Modal) keeps only the preaching, uploads it to ICGG's YouTube as unlisted and adds it
// to the portal's sermons table, so it shows up on /predicaciones.
//
// Environment (Netlify):
//   YT_API_KEY            YouTube Data API v3 key (shared with /api/live)
//   FELIX_WEBHOOK_URL     the Modal web endpoint that starts a Felix run
//   FELIX_WEBHOOK_SECRET  shared secret, sent as a Bearer token
// Each stream is sent once; sent ids are kept in the Netlify Blobs store "felix".
import { getStore } from '@netlify/blobs';
import { churchDay, recentVideos } from './lib/youtube.mjs';

const MIN_SERVICE_SECONDS = 45 * 60;
const SETTLE_MINUTES = 20; // YouTube needs a little while to finish the recording after a stream ends
const LOOKBACK_HOURS = 72;
const TITLE_SKIP = /niñ|nin[oa]s|kids|estudio/i;

export default async () => {
  const url = process.env.FELIX_WEBHOOK_URL;
  const secret = process.env.FELIX_WEBHOOK_SECRET;
  if (!url || !secret) return console.log('felix-watch: FELIX_WEBHOOK_URL or FELIX_WEBHOOK_SECRET not set; nothing to do');

  const vids = await recentVideos(10);
  const now = Date.now();
  const store = getStore('felix');
  for (const v of vids) {
    if (!v.wasLive || !v.endedAt || !v.public) continue;
    const ended = new Date(v.endedAt).getTime();
    if (now - ended < SETTLE_MINUTES * 60e3 || now - ended > LOOKBACK_HOURS * 3600e3) continue;
    if (churchDay(v.startedAt) !== 0 || v.seconds < MIN_SERVICE_SECONDS || TITLE_SKIP.test(v.title)) continue;
    if (await store.get(`sent/${v.id}`)) continue;

    const r = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${secret}` },
      body: JSON.stringify({ secret, videoId: v.id, title: v.title, startedAt: v.startedAt, endedAt: v.endedAt, seconds: v.seconds }),
      signal: AbortSignal.timeout(20000),
    });
    if (!r.ok) {
      console.log(`felix-watch: Felix answered ${r.status} for ${v.id}; will try again next run`);
      continue;
    }
    await store.set(`sent/${v.id}`, JSON.stringify({ at: new Date().toISOString(), title: v.title }));
    console.log(`felix-watch: sent ${v.id} "${v.title}" to Felix`);
  }
};

export const config = { schedule: '*/10 * * * *' };
