// Vercel serverless function: returns the next plan's order of service from
// Planning Center Services for the Run-of-Show widget.
//
// Environment variables (set in Vercel, never in code):
//   PCO_APP_ID            Personal Access Token application ID
//   PCO_SECRET            Personal Access Token secret
//   PCO_ALLOWED_TYPES     comma-separated service type IDs this endpoint may read
//   PCO_DEFAULT_TYPE      service type ID used when none is given

const BASE = 'https://api.planningcenteronline.com/services/v2';

export default async function handler(req, res) {
  const appId = process.env.PCO_APP_ID;
  const secret = process.env.PCO_SECRET;
  if (!appId || !secret) {
    return res.status(500).json({ error: 'Planning Center token is not configured' });
  }

  const allowed = (process.env.PCO_ALLOWED_TYPES || '').split(',').map(s => s.trim()).filter(Boolean);
  const requested = String(req.query.serviceType || process.env.PCO_DEFAULT_TYPE || '');
  if (!/^\d+$/.test(requested) || !allowed.includes(requested)) {
    return res.status(400).json({ error: 'Service type is not allowed' });
  }

  const headers = {
    Authorization: 'Basic ' + Buffer.from(`${appId}:${secret}`).toString('base64'),
  };

  try {
    const plansRes = await fetch(
      `${BASE}/service_types/${requested}/plans?filter=future&order=sort_date&per_page=1`,
      { headers }
    );
    if (!plansRes.ok) {
      return res.status(502).json({ error: `Planning Center returned ${plansRes.status} for plans` });
    }
    const plans = (await plansRes.json()).data || [];
    if (!plans.length) {
      return res.status(200).json({ plan: null, items: [] });
    }
    const plan = plans[0];

    const itemsRes = await fetch(
      `${BASE}/service_types/${requested}/plans/${plan.id}/items?per_page=100`,
      { headers }
    );
    if (!itemsRes.ok) {
      return res.status(502).json({ error: `Planning Center returned ${itemsRes.status} for items` });
    }
    const items = ((await itemsRes.json()).data || []).map(i => ({
      title: i.attributes.title || '',
      type: i.attributes.item_type || '',
      seconds: i.attributes.length || 0,
    }));

    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    return res.status(200).json({
      plan: { id: plan.id, title: plan.attributes.title || '', date: plan.attributes.sort_date || null },
      items,
    });
  } catch (err) {
    return res.status(502).json({ error: 'Could not reach Planning Center' });
  }
}
