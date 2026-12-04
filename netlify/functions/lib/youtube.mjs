// Shared YouTube Data API v3 reads for /api/live and the Felix watcher.
// Each refresh costs about 2 quota units (playlistItems + videos); the free quota is 10,000 a day.

export const CHANNEL = process.env.YT_CHANNEL_ID || 'UCwLSF-yHAJOWQQhYSoqUb8A';
export const KEY = process.env.YT_API_KEY || '';
export const TZ = 'America/New_York';

export const seconds = (d) => {
  const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d || '') || [];
  return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0);
};

async function getJson(url) {
  const r = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`YouTube answered ${r.status}`);
  return r.json();
}

/** The channel's newest videos with snippet, duration, live details and privacy. Newest first. */
export async function recentVideos(count = 15) {
  if (!KEY) throw new Error('YT_API_KEY is not set');
  const uploads = 'UU' + CHANNEL.slice(2);
  const list = await getJson(`https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&maxResults=${count}&playlistId=${uploads}&key=${KEY}`);
  const ids = (list.items || []).map((i) => i.contentDetails && i.contentDetails.videoId).filter(Boolean);
  if (!ids.length) return [];
  const vids = await getJson(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,liveStreamingDetails,status&id=${ids.join(',')}&key=${KEY}`);
  return (vids.items || [])
    .map((v) => {
      const sn = v.snippet || {};
      const ld = v.liveStreamingDetails || {};
      return {
        id: v.id,
        title: (sn.title || '').trim(),
        state: sn.liveBroadcastContent || 'none', // 'live' | 'upcoming' | 'none'
        public: !v.status || v.status.privacyStatus === 'public',
        embeddable: !v.status || v.status.embeddable !== false,
        startedAt: ld.actualStartTime || null,
        endedAt: ld.actualEndTime || null,
        published: ld.actualStartTime || ld.scheduledStartTime || sn.publishedAt,
        seconds: seconds(v.contentDetails && v.contentDetails.duration),
        wasLive: !!ld.actualStartTime,
      };
    })
    .sort((a, b) => new Date(b.published) - new Date(a.published));
}

/** Weekday (0 = Sunday) of an instant in the church's time zone. */
export const churchDay = (iso) =>
  ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(new Date(iso)));
