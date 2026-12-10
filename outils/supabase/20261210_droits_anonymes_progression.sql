-- Audit de sécurité du 10/12/2026 : constats E1 (partie base), F1 et M2.
-- Projet Supabase « ludo jeu » (qxaaqcivtnhikppwmgdh). Migration appliquée sous le nom « droits_anonymes_progression ».
--
-- Ce que le jeu utilise vraiment (vérifié dans js/compte.js et dans les fonctions de la base) :
--  - progression : le navigateur la LIT (GET /rest/v1/progression?select=donnees&user_id=eq.…) et l'ÉCRIT par un
--    « upsert » (POST /rest/v1/progression, Prefer: resolution=merge-duplicates) = INSERT + UPDATE. Aucun DELETE direct :
--    la suppression du compte passe par une fonction de la base (cascade depuis auth.users).
--  - quiz_parties, reperes_parties, mj_parties : jamais lues ni écrites directement par le navigateur ; tout passe par
--    les fonctions enregistrer_quiz / enregistrer_reperes / enregistrer_mj / record_reperes / record_mj, qui sont
--    « security definer » (elles s'exécutent avec les droits de leur propriétaire, pas ceux du joueur).
--  - Les vues qui lisent ces tables (quiz_stats, reperes_stats, mj_classement, comptes) sont déjà fermées à anon et
--    authenticated ; les déclencheurs sur progression sont « security definer ».

-- ---------- F1 : ne garder que les droits nécessaires ----------
-- Recommandation Supabase : retirer tous les droits puis ne redonner que le nécessaire.
revoke all on public.progression, public.quiz_parties, public.reperes_parties, public.mj_parties from anon, authenticated;
grant select, insert, update on public.progression to authenticated;

-- La règle de suppression directe ne sert plus (pas de droit DELETE) : on la retire pour ne garder qu'une barrière claire.
drop policy if exists "supprimer sa progression" on public.progression;

-- ---------- E1 : les comptes anonymes ne peuvent plus écrire ----------
-- Un utilisateur anonyme reçoit le rôle authenticated comme un vrai compte ; seul le champ is_anonymous de son jeton
-- le distingue (docs Supabase « Anonymous Sign-Ins », Access control). Le jeu n'a plus de mode invité depuis la v10.58.
drop policy if exists "créer sa progression" on public.progression;
create policy "créer sa progression" on public.progression for insert to authenticated
  with check ((select auth.uid()) = user_id and (select (auth.jwt() ->> 'is_anonymous')::boolean) is not true);

drop policy if exists "modifier sa progression" on public.progression;
create policy "modifier sa progression" on public.progression for update to authenticated
  using ((select auth.uid()) = user_id and (select (auth.jwt() ->> 'is_anonymous')::boolean) is not true)
  with check ((select auth.uid()) = user_id and (select (auth.jwt() ->> 'is_anonymous')::boolean) is not true);

-- La lecture reste permise (un ancien invité peut encore récupérer ce qu'il avait, sans rien changer).

-- ---------- M2 : taille et forme de progression.donnees ----------
-- Le 10/12/2026 : 9 progressions, la plus grosse fait 50 334 octets en texte JSON (12 361 octets compressés), moyenne ≈ 2,5 Ko
-- compressés. Seuil : 1 000 000 octets de texte, soit environ 20 fois la plus grosse (le journal, les parties et les visites
-- sont déjà plafonnés dans js/etoiles.js ; seuls parJour et les joueurs grandissent avec le temps).
-- Forme : un objet JSON ; les champs lus par les déclencheurs (total, gemmes) et les listes connues gardent leur type
-- quand ils sont présents (un champ absent reste permis : le jeu complète les champs manquants).
alter table public.progression drop constraint if exists progression_taille_forme;
alter table public.progression add constraint progression_taille_forme check (
  jsonb_typeof(donnees) = 'object'
  and octet_length(donnees::text) <= 1000000
  and (not (donnees ? 'total')   or jsonb_typeof(donnees -> 'total')   = 'number')
  and (not (donnees ? 'gemmes')  or jsonb_typeof(donnees -> 'gemmes')  = 'number')
  and (not (donnees ? 'joueurs') or jsonb_typeof(donnees -> 'joueurs') = 'array')
  and (not (donnees ? 'journal') or jsonb_typeof(donnees -> 'journal') = 'array')
  and (not (donnees ? 'parties') or jsonb_typeof(donnees -> 'parties') = 'array')
  and (not (donnees ? 'visites') or jsonb_typeof(donnees -> 'visites') = 'array')
);
