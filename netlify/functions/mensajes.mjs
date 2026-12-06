// GET /api/mensajes
// Latest full services from ICGG's YouTube channel, plus the live stream when one is on.
// With YT_API_KEY set (YouTube Data API v3): durations, short clips skipped, live detection.
// Without it: falls back to the channel's public RSS feed (newest uploads, no durations or live flag).
import { parseTitle } from './lib/titles.mjs';

// ICGG — Iglesia Cristiana Gracia y Gloria (Sanford, FL)
// @iglesiacristianagraciayglo1051
const CHANNEL = process.env.YT_CHANNEL_ID || 'UCwLSF-yHAJOWQQhYSoqUb8A';
const KEY = process.env.YT_API_KEY || '';
const MIN_FULL_SECONDS = 20 * 60; // anything shorter is a clip, not a service
const MAX_ITEMS = 60;              // how many services the library shows
const MAX_SCAN = 200;             // how many recent uploads to scan for services

const iso = (d) => {
  const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d || '') || [];
  return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0);
};

function shape(id, rawTitle, date, dur, thumbs) {
  const p = parseTitle(rawTitle);
  const thumb = (thumbs && (thumbs.maxres || thumbs.standard || thumbs.high || thumbs.medium || {}).url) || `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  return { id, title: p.title, ref: p.ref, by: p.by, date, dur: dur || 0, thumb };
}

async function getJson(url) {
  const r = await fetch(url, { headers: { accept: 'application/json' } });
  if (!r.ok) throw new Error(`YouTube ${r.status}`);
  return r.json();
}

async function fromApi() {
  const uploads = 'UU' + CHANNEL.slice(2);

  // Page through the uploads playlist to collect recent video IDs (up to MAX_SCAN).
  const ids = [];
  let pageToken = '';
  while (ids.length < MAX_SCAN) {
    const url = `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&maxResults=50&playlistId=${uploads}&key=${KEY}${pageToken ? `&pageToken=${pageToken}` : ''}`;
    const list = await getJson(url);
    for (const i of list.items || []) {
      const vid = i.contentDetails && i.contentDetails.videoId;
      if (vid) ids.push(vid);
    }
    pageToken = list.nextPageToken || '';
    if (!pageToken) break;
  }
  if (!ids.length) return { source: 'api', live: null, items: [] };

  // The videos endpoint accepts at most 50 IDs per call, so request in chunks.
  let live = null;
  const items = [];
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50);
    const vids = await getJson(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,liveStreamingDetails,status&id=${chunk.join(',')}&key=${KEY}`);
    for (const v of vids.items || []) {
      if (v.status && v.status.privacyStatus !== 'public') continue;
      if (v.status && v.status.embeddable === false) continue;
      const sn = v.snippet || {};
      const when = (v.liveStreamingDetails && (v.liveStreamingDetails.actualStartTime || v.liveStreamingDetails.scheduledStartTime)) || sn.publishedAt;
      if (sn.liveBroadcastContent === 'live') {
        if (!live) live = shape(v.id, sn.title, when, 0, sn.thumbnails);
        continue;
      }
      if (sn.liveBroadcastContent === 'upcoming') continue;
      const dur = iso(v.contentDetails && v.contentDetails.duration);
      if (dur < MIN_FULL_SECONDS) continue;
      items.push(shape(v.id, sn.title, when, dur, sn.thumbnails));
    }
  }
  items.sort((a, b) => new Date(b.date) - new Date(a.date));
  return { source: 'api', live, items: items.slice(0, MAX_ITEMS) };
}

async function fromFeed() {
  const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL}`);
  if (!r.ok) throw new Error(`Feed ${r.status}`);
  const xml = await r.text();
  const unesc = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const items = [];
  for (const entry of xml.split('<entry>').slice(1)) {
    const id = (/<yt:videoId>([^<]+)</.exec(entry) || [])[1];
    const title = unesc((/<title>([^<]*)</.exec(entry) || [])[1] || '');
    const date = (/<published>([^<]+)</.exec(entry) || [])[1];
    if (!id || /\/shorts\//.test(entry)) continue;
    items.push(shape(id, title, date, 0, null));
  }
  return { source: 'feed', live: null, items: items.slice(0, MAX_ITEMS) };
}

export default async () => {
  let data;
  try {
    data = KEY ? await fromApi() : await fromFeed();
  } catch (e) {
    try { data = KEY ? await fromFeed() : null; } catch (e2) { data = null; }
  }
  const ok = !!(data && data.items && data.items.length);
  const body = JSON.stringify(ok ? { ok: true, ...data, updated: new Date().toISOString() } : { ok: false, live: null, items: [] });
  // Short cache while a stream is live so the banner appears and clears quickly.
  const ttl = ok && data.live ? 60 : ok ? 300 : 60;
  return new Response(body, {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=60',
      'netlify-cdn-cache-control': `public, s-maxage=${ttl}, stale-while-revalidate=600`
    }
  });
};
