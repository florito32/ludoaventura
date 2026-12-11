-- Bouton « Supprimer définitivement mon compte et mes données » (Mon compte › Confidentialité et RGPD).
-- Projet Supabase « ludo jeu » (qxaaqcivtnhikppwmgdh). Migration appliquée le 11/12/2026 sous le nom « supprimer_mon_compte ».
--
-- Pourquoi : la migration du 23/11 (20261123_supprimer_compte.sql) n'avait jamais été appliquée (outil Supabase resté en
-- attente de confirmation) ; le jeu appelait une fonction absente et la suppression échouait (backlog 467 et 735).
--
-- Ce que fait la fonction : le jeu l'appelle avec le jeton du joueur connecté, après une confirmation. Elle supprime
-- UNIQUEMENT le compte de l'appelant (auth.uid()) dans auth.users. Toutes les tables qui pointent vers auth.users sont en
-- « on delete cascade » (vérifié le 11/12/2026) : progression, profils (le pseudo est libéré), profils_joueurs, stats_joueur,
-- etoiles_jour, parties_jour, quiz_parties, reperes_parties, mj_parties, localisation_compte, admins, et côté
-- authentification les sessions, identités (Google) et jetons. Une seule suppression suffit donc, et une nouvelle table
-- liée au compte sera effacée elle aussi sans changer cette fonction.
create or replace function public.supprimer_mon_compte()
returns boolean
language plpgsql
security definer
set search_path = ''
as $f$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then return false; end if;  -- pas connecté : rien à supprimer
  delete from auth.users where id = v_uid;
  return found;
end
$f$;

comment on function public.supprimer_mon_compte() is
  'Supprime le compte du joueur connecté et, par cascade, toutes ses données (RGPD, bouton « Supprimer mon compte »).';

-- Seuls les joueurs connectés peuvent l'appeler (jamais sans connexion).
revoke all on function public.supprimer_mon_compte() from public, anon, authenticated;
grant execute on function public.supprimer_mon_compte() to authenticated;
