// Netlify runs this function automatically every time a verified (non-spam)
// form submission is created. It is the hook for future automations:
// confirmation emails, internal notifications, routing, CRM sync.
//
// Out of the box it does NOTHING except log a routing decision.
// To forward leads, set LEAD_WEBHOOK_URL in Netlify (Site configuration →
// Environment variables), e.g. a Zapier/Make "Catch Hook" URL. Optional
// routing targets can be set with ROUTE_* variables (see README).
// No credentials are stored in this file.

const ROUTES = [
  { match: /redesign|new website/i, team: 'websites', env: 'ROUTE_WEBSITES' },
  { match: /management/i, team: 'management', env: 'ROUTE_MANAGEMENT' },
  { match: /automation/i, team: 'automation', env: 'ROUTE_AUTOMATION' },
  { match: /google ads|advertising/i, team: 'advertising', env: 'ROUTE_ADVERTISING' },
];

export default async (req) => {
  let body;
  try { body = await req.json(); } catch { return new Response('Bad payload', { status: 400 }); }
  const sub = body?.payload ?? {};
  if (sub.form_name !== 'request-information') return new Response('Ignored', { status: 200 });

  const d = sub.data ?? {};
  const services = String(d.services_summary || d.services || '');
  const teams = ROUTES.filter((r) => r.match.test(services));
  const lead = {
    received_at: sub.created_at,
    full_name: d.full_name,
    business_name: d.business_name,
    email: d.email,
    phone: d.phone,
    website_url: d.website_url || null,
    business_location: d.business_location || null,
    services,
    message: d.message || null,
    source: d.lead_source || 'Website',
    routed_to: teams.length ? teams.map((t) => t.team) : ['general'],
    route_targets: teams.map((t) => process.env[t.env]).filter(Boolean),
  };

  console.log(`[lead] ${lead.business_name} → ${lead.routed_to.join(', ')}`);

  const hook = process.env.LEAD_WEBHOOK_URL;
  if (!hook) return new Response('Logged (no webhook configured)', { status: 200 });

  try {
    const res = await fetch(hook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead) });
    if (!res.ok) console.error(`[lead] webhook responded ${res.status}`);
  } catch (err) {
    console.error('[lead] webhook failed', err);
  }
  return new Response('OK', { status: 200 });
};
