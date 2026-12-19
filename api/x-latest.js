// GET /api/x-latest — latest original posts from @InsiderGeo via the official X API v2.
// Requires the Vercel environment variable X_BEARER_TOKEN (never commit the token).
// The response is cached on Vercel's CDN for 10 minutes, so X is called at most ~6 times/hour.

const USER_ID = '1506407811999277062'; // @InsiderGeo
const HANDLE = 'InsiderGeo';
const COUNT = 5;

function decodeEntities(s) {
  return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

function cleanText(t) {
  let text = (t.note_tweet && t.note_tweet.text) || t.text || '';
  text = decodeEntities(text);
  // drop t.co links (media / quote attachments) — the card links to the post itself
  text = text.replace(/https?:\/\/t\.co\/\w+/g, '');
  return text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

module.exports = async (req, res) => {
  const token = process.env.X_BEARER_TOKEN;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (!token) {
    res.setHeader('Cache-Control', 's-maxage=300');
    return res.status(200).json({ ok: false, error: 'not_configured', posts: [] });
  }

  // Threads are self-replies, which exclude=replies does not remove: keep only the first post
  // of each conversation (id === conversation_id). Fetch a second page only if needed.
  const fetchPage = async (next) => {
    const url = new URL(`https://api.x.com/2/users/${USER_ID}/tweets`);
    url.searchParams.set('max_results', '20');
    url.searchParams.set('exclude', 'replies,retweets');
    url.searchParams.set('tweet.fields', 'created_at,note_tweet,conversation_id,referenced_tweets');
    if (next) url.searchParams.set('pagination_token', next);
    const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) { const err = new Error('x_api'); err.status = r.status; throw err; }
    return r.json();
  };

  try {
    const heads = [];
    let next = null;
    for (let page = 0; page < 2 && heads.length < COUNT; page++) {
      const data = await fetchPage(next);
      for (const t of data.data || []) {
        const isReply = (t.referenced_tweets || []).some(x => x.type === 'replied_to');
        if (t.conversation_id && t.conversation_id !== t.id) continue;
        if (isReply) continue;
        const text = cleanText(t);
        if (!text) continue;
        heads.push({ id: t.id, created_at: t.created_at, text, url: `https://x.com/${HANDLE}/status/${t.id}` });
      }
      next = data.meta && data.meta.next_token;
      if (!next) break;
    }
    const posts = heads.slice(0, COUNT);

    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
    return res.status(200).json({ ok: true, handle: HANDLE, posts });
  } catch (e) {
    res.setHeader('Cache-Control', e.status ? 's-maxage=120' : 's-maxage=60');
    return res.status(200).json({ ok: false, error: e.status ? `x_api_${e.status}` : 'fetch_failed', posts: [] });
  }
};
