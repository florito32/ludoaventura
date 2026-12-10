-- Audit de sécurité E1 (10/12/2026, BACKLOG ligne 725) : plus aucune nouvelle connexion anonyme.
-- Le mode invité est retiré du jeu depuis la v10.59 (26/11/2026), mais le réglage Supabase « Allow anonymous sign-ins »
-- restait actif : n'importe qui pouvait encore créer des comptes anonymes en masse avec la clé publique du jeu
-- (Supabase le signale : https://supabase.com/docs/guides/auth/auth-anonymous#abuse-prevention-and-rate-limits).
-- Ce déclencheur refuse dans la base toute création d'utilisateur anonyme, quel que soit le réglage du tableau de bord.
-- Les comptes e-mail et Google ne sont pas touchés (clause WHEN). Les anciens invités déjà créés restent tels quels.
-- Pour revenir en arrière : drop trigger refuser_connexion_anonyme on auth.users;
create or replace function public.refuser_connexion_anonyme()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Connexions anonymes désactivées (audit de sécurité E1, 10/12/2026)' using errcode = 'P0001';
end;
$$;

-- Fonction de déclencheur seulement : personne ne doit pouvoir l'appeler par l'API.
revoke execute on function public.refuser_connexion_anonyme() from public, anon, authenticated;

drop trigger if exists refuser_connexion_anonyme on auth.users;
create trigger refuser_connexion_anonyme
  before insert on auth.users
  for each row
  when (new.is_anonymous)
  execute function public.refuser_connexion_anonyme();
