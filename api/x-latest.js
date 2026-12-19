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

  const url = new URL(`https://api.x.com/2/users/${USER_ID}/tweets`);
  url.searchParams.set('max_results', '10');            // API minimum is 5; 10 leaves room after filtering
  url.searchParams.set('exclude', 'replies,retweets');
  url.searchParams.set('tweet.fields', 'created_at,note_tweet');

  try {
    const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) {
      res.setHeader('Cache-Control', 's-maxage=120');
      return res.status(200).json({ ok: false, error: `x_api_${r.status}`, posts: [] });
    }
    const data = await r.json();
    const posts = (data.data || [])
      .map(t => ({
        id: t.id,
        created_at: t.created_at,
        text: cleanText(t),
        url: `https://x.com/${HANDLE}/status/${t.id}`,
      }))
      .filter(p => p.text.length > 0)
      .slice(0, COUNT);

    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
    return res.status(200).json({ ok: true, handle: HANDLE, posts });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=60');
    return res.status(200).json({ ok: false, error: 'fetch_failed', posts: [] });
  }
};
