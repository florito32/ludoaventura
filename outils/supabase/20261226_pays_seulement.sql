-- Audit de sécurité M5 (26/12/2026, choix de l'utilisateur) : on ne garde que le PAYS de chaque compte.
-- Les adresses IP et les villes déjà enregistrées sont effacées avec leurs colonnes. À appliquer APRÈS le déploiement
-- de la nouvelle fonction serveur « localiser » (l'ancienne écrivait dans ces colonnes).
drop view public.comptes;
alter table public.localisation_compte drop column derniere_ip, drop column ville;
comment on table public.localisation_compte is 'Ludoaventura : pays approximatif du compte (ni adresse IP ni ville, audit M5). Effacé avec le compte.';
create view public.comptes as
select u.id as user_id,
  case when u.is_anonymous then 'ancien invité' when u.raw_app_meta_data ->> 'provider' = 'google' then 'Google' else 'e-mail' end as type_compte,
  u.email, pr.pseudo, u.created_at as cree_le, u.last_sign_in_at as derniere_connexion, g.mis_a_jour as derniere_sauvegarde,
  coalesce(n.nb, 0) as nb_profils, n.noms as profils,
  coalesce(pa.total, 0) as parties_total, coalesce(pa.aujourdhui, 0) as parties_aujourdhui, coalesce(pa.ce_mois, 0) as parties_ce_mois,
  l.pays, l.maj_le as localise_le
from auth.users u
left join public.profils pr on pr.user_id = u.id
left join public.progression g on g.user_id = u.id
left join public.localisation_compte l on l.user_id = u.id
left join lateral (
  select count(*) as nb, string_agg(nom, ', ' order by joueur_id) as noms from public.profils_joueurs where user_id = u.id
) n on true
left join lateral (
  select sum(parties) as total,
         sum(parties) filter (where jour = (now() at time zone 'Europe/Paris')::date) as aujourdhui,
         sum(parties) filter (where jour >= date_trunc('month', now() at time zone 'Europe/Paris')::date) as ce_mois
  from public.parties_jour where user_id = u.id
) pa on true
order by u.created_at desc;
comment on view public.comptes is 'Ludoaventura : un compte par ligne (e-mail, type, dernière connexion, nombre de profils, parties, pays).';
revoke all on public.comptes from public, anon, authenticated;
