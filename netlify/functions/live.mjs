// GET /api/live
// Is ICGG live on YouTube right now, and what was the last full service?
// { ok, live: {id,title,startedAt} | null, last: {id,title,date,seconds} | null, updated }
// Cached at Netlify's edge: 60 s while live, 120 s otherwise, so every visitor shares one YouTube call.
import { recentVideos } from './lib/youtube.mjs';

const MIN_FULL_SECONDS = 20 * 60; // shorter uploads are clips, not services

export default async () => {
  let body;
  try {
    const vids = await recentVideos(15);
    const liveV = vids.find((v) => v.state === 'live' && v.public && v.embeddable);
    const lastV = vids.find((v) => v.state === 'none' && v.public && v.embeddable && v.seconds >= MIN_FULL_SECONDS);
    body = {
      ok: true,
      live: liveV ? { id: liveV.id, title: liveV.title, startedAt: liveV.startedAt } : null,
      last: lastV ? { id: lastV.id, title: lastV.title, date: lastV.published, seconds: lastV.seconds } : null,
    };
  } catch (e) {
    body = { ok: false, live: null, last: null, error: String(e.message || e) };
  }
  body.updated = new Date().toISOString();
  const ttl = body.live ? 60 : body.ok ? 120 : 30;
  return new Response(JSON.stringify(body), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=30',
      'netlify-cdn-cache-control': `public, s-maxage=${ttl}, stale-while-revalidate=300`,
    },
  });
};

export const config = { path: '/api/live' };
