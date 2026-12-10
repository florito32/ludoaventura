-- Rôle « auteur » vérifié par la base (audit de sécurité F3, 10/12/2026 ; choix de l'utilisateur : rôle vérifié par Supabase).
-- Appliqué au projet Supabase « ludo jeu » (migration « admins »). Copie gardée ici pour mémoire.
--
-- Avant : js/version.js comparait l'e-mail de la session du navigateur à l'adresse personnelle de l'auteur, écrite dans le code public.
-- Maintenant : la table admins liste les comptes « auteur » (identifiant seulement, aucune adresse) ; le jeu demande est_admin() avec le
-- jeton du joueur connecté ; la base répond d'après auth.uid(), que le navigateur ne peut pas choisir.
-- La ligne de l'auteur est ajoutée à part, dans le tableau de bord (jamais dans le dépôt public) :
--   insert into public.admins (user_id) select id from auth.users where email = '…';
-- Limite assumée : ceci ne fait que masquer un affichage. L'historique des versions (js/version-historique.js) reste un fichier public.
-- Une vraie fonction d'administration future devra elle aussi vérifier ce rôle CÔTÉ BASE (RLS ou fonction), jamais dans le navigateur.

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  ajoute_le timestamptz not null default now()
);
alter table public.admins enable row level security;
-- Aucune règle RLS et aucun droit : personne ne lit ni n'écrit cette table depuis le jeu (seulement via est_admin()).
revoke all on table public.admins from public, anon, authenticated;

create or replace function public.est_admin()
returns boolean language sql stable security definer set search_path = '' as $f$
  select auth.uid() is not null and exists (select 1 from public.admins a where a.user_id = auth.uid());
$f$;

revoke all on function public.est_admin() from public, anon, authenticated;
grant execute on function public.est_admin() to authenticated;
