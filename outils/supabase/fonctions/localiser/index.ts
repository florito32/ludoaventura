// Edge Function « localiser » (26/11/2026, réduite le 26/12/2026, audit de sécurité M5) : enregistre le PAYS du compte qui l'appelle.
// - Ni l'adresse IP ni la ville ne sont enregistrées (minimisation, RGPD). Un appel externe par compte et par mois au plus.
// - Le jeu l'appelle avec le jeton du joueur connecté (JWT vérifié par Supabase). Les invités sont ignorés.
// - L'adresse IP vient de la session enregistrée par Supabase Auth (auth.sessions), pas d'un en-tête envoyé par le navigateur.
// - Géolocalisation : https://api.country.is (gratuit, 10 requêtes/s). Résultat approximatif.
import { createClient } from 'npm:@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const UN_MOIS = 30 * 24 * 3600 * 1000
const reponse = (corps: unknown, statut = 200) =>
  new Response(JSON.stringify(corps), { status: statut, headers: { ...CORS, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const jeton = (req.headers.get('Authorization') ?? '').replace(/^Bearer /i, '')
  const { data: u, error } = await admin.auth.getUser(jeton)
  if (error || !u?.user) return reponse({ ok: false, raison: 'non connecté' }, 401)
  if (u.user.is_anonymous) return reponse({ ok: false, raison: 'invité ignoré' })

  const { data: ancienne } = await admin.from('localisation_compte').select('pays, maj_le').eq('user_id', u.user.id).maybeSingle()
  if (ancienne?.pays && Date.now() - Date.parse(ancienne.maj_le) < UN_MOIS) return reponse({ ok: true, inchange: true })

  const { data: ip } = await admin.rpc('derniere_ip_session', { p_uid: u.user.id })
  if (!ip) return reponse({ ok: false, raison: 'pas d\'adresse IP' })

  let pays: string | null = null
  try {
    const r = await fetch(`https://api.country.is/${encodeURIComponent(ip)}`, { signal: AbortSignal.timeout(5000) })
    if (r.ok) {
      const j = await r.json()
      pays = typeof j.country === 'string' ? j.country.slice(0, 2) : null
    }
  } catch (_) { /* service indisponible : on réessaiera à la prochaine ouverture */ }
  if (!pays) return reponse({ ok: false, raison: 'pays inconnu' })

  const { error: e2 } = await admin.from('localisation_compte').upsert(
    { user_id: u.user.id, pays, maj_le: new Date().toISOString() }, { onConflict: 'user_id' })
  if (e2) return reponse({ ok: false, raison: 'enregistrement impossible' }, 500)
  return reponse({ ok: true, pays })
})
