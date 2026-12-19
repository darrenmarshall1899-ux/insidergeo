// GET /api/x-usage — daily Post-read consumption of the GeoInsider X developer project.
// Read-only summary (counts only, no token or account data). CDN-cached for 1 hour.
module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const token = process.env.X_BEARER_TOKEN;
  if (!token) { res.setHeader('Cache-Control', 's-maxage=300'); return res.status(200).json({ ok: false, error: 'not_configured' }); }
  const url = new URL('https://api.x.com/2/usage/tweets');
  url.searchParams.set('days', '7');
  url.searchParams.set('usage.fields', 'daily_project_usage,project_usage,project_cap,cap_reset_day');
  try {
    const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) { res.setHeader('Cache-Control', 's-maxage=120'); return res.status(200).json({ ok: false, error: `x_api_${r.status}` }); }
    const d = (await r.json()).data || {};
    const daily = ((d.daily_project_usage && d.daily_project_usage.usage) || [])
      .map(u => ({ date: u.date, post_reads: Number(u.usage) }));
    res.setHeader('Cache-Control', 's-maxage=3600');
    return res.status(200).json({
      ok: true, checked_at: new Date().toISOString(),
      daily, billing_cycle_total: Number(d.project_usage || 0),
      monthly_cap: Number(d.project_cap || 0), cap_reset_day: d.cap_reset_day ?? null,
    });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=60');
    return res.status(200).json({ ok: false, error: 'fetch_failed' });
  }
};
