-- Mini-jeux chronométrés (demande de l'utilisateur du 30/11/2026, backlog lignes 579 à 583) : une table pour TOUS les nouveaux mini-jeux
-- (Attrape le chiffre, puis les autres jeux des chiffres et des lettres, puis la Course aux étoiles à 30 réponses).
-- Appliqué au projet Supabase « ludo jeu » (migration « mj_parties »). Copie gardée ici pour mémoire.
--
-- Une ligne par partie terminée : `jeu` (identifiant du mini-jeu, ex. « chiffres »), `variante` (réglage joué, ex. le chiffre cherché),
-- `score` (jeux à score : plus haut = mieux) OU `temps_ms` (jeux à temps : plus bas = mieux), `erreurs`.
-- Le record d'un profil est son meilleur score (ou son meilleur temps) dans ce jeu, toutes variantes confondues (comme la Chasse aux lettres).
-- Le jeu n'écrit que par enregistrer_mj() et ne lit que par record_mj(), avec le jeton du joueur connecté ; la table n'a aucune règle
-- d'insertion directe. Score borné (0 à 1000) et temps borné (1 h) pour refuser les envois absurdes.
create table if not exists public.mj_parties (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade, -- supprimé avec le compte
  joueur_id text not null default '',                                  -- profil de joueur du compte (« j-1 »…)
  jeu text not null check (jeu ~ '^[a-z0-9-]{2,30}$'),
  variante text not null default '' check (length(variante) <= 40),
  score int check (score between 0 and 1000),
  temps_ms int check (temps_ms between 0 and 3600000),
  erreurs int not null default 0 check (erreurs between 0 and 5000),
  cree_le timestamptz not null default now(),
  check (score is not null or temps_ms is not null)
);
create index if not exists mj_parties_joueur on public.mj_parties (jeu, user_id, joueur_id);
alter table public.mj_parties enable row level security;
drop policy if exists mj_parties_lecture on public.mj_parties;
create policy mj_parties_lecture on public.mj_parties for select to authenticated using (user_id = (select auth.uid()));

-- Enregistre la partie et rend { record_avant, record, joueurs, battus, pourcentage }.
--  - jeu à score (p_temps_ms nul) : record = meilleur score ; battus = AUTRES profils dont le meilleur score est strictement plus bas ;
--  - jeu à temps (p_score nul)    : record = meilleur (plus petit) temps ; battus = AUTRES profils dont le meilleur temps est strictement plus haut.
-- record_avant est nul si le profil n'avait pas encore joué ; pourcentage est nul s'il n'y a aucun autre profil.
create or replace function public.enregistrer_mj(p_jeu text, p_score int, p_temps_ms int, p_erreurs int, p_variante text default '', p_joueur text default '')
returns jsonb language plpgsql security definer set search_path = '' as $f$
declare
  v_uid uuid := auth.uid();
  v_joueur text := left(coalesce(p_joueur, ''), 40);
  v_avant int;
  v_apres int;
  v_joueurs int;
  v_battus int;
begin
  if v_uid is null then return null; end if;
  if (p_score is null) = (p_temps_ms is null) then return null; end if; -- un score OU un temps, jamais les deux
  if p_temps_ms is null then
    select max(score) into v_avant from public.mj_parties where user_id = v_uid and joueur_id = v_joueur and jeu = p_jeu and score is not null;
    v_apres := greatest(coalesce(v_avant, 0), p_score);
    select count(*), count(*) filter (where meilleur < p_score) into v_joueurs, v_battus from (
      select max(score) as meilleur from public.mj_parties where jeu = p_jeu and score is not null and not (user_id = v_uid and joueur_id = v_joueur)
      group by user_id, joueur_id) t;
  else
    select min(temps_ms) into v_avant from public.mj_parties where user_id = v_uid and joueur_id = v_joueur and jeu = p_jeu and temps_ms is not null;
    v_apres := least(coalesce(v_avant, p_temps_ms), p_temps_ms);
    select count(*), count(*) filter (where meilleur > p_temps_ms) into v_joueurs, v_battus from (
      select min(temps_ms) as meilleur from public.mj_parties where jeu = p_jeu and temps_ms is not null and not (user_id = v_uid and joueur_id = v_joueur)
      group by user_id, joueur_id) t;
  end if;
  insert into public.mj_parties (user_id, joueur_id, jeu, variante, score, temps_ms, erreurs)
  values (v_uid, v_joueur, p_jeu, left(coalesce(p_variante, ''), 40), p_score, p_temps_ms, p_erreurs);
  return jsonb_build_object('record_avant', v_avant, 'record', v_apres, 'joueurs', v_joueurs, 'battus', v_battus,
    'pourcentage', case when v_joueurs > 0 then round(v_battus * 100.0 / v_joueurs)::int end);
end
$f$;
revoke all on function public.enregistrer_mj(text, int, int, int, text, text) from public, anon, authenticated;
grant execute on function public.enregistrer_mj(text, int, int, int, text, text) to authenticated;

-- Record du profil dans un jeu : { score, temps_ms } (nuls s'il n'a pas encore joué) ; affiché sur l'écran de préparation.
create or replace function public.record_mj(p_jeu text, p_joueur text default '')
returns jsonb language sql stable security definer set search_path = '' as $f$
  select jsonb_build_object('score', max(score), 'temps_ms', min(temps_ms)) from public.mj_parties
  where user_id = auth.uid() and joueur_id = left(coalesce(p_joueur, ''), 40) and jeu = p_jeu
$f$;
revoke all on function public.record_mj(text, text) from public, anon, authenticated;
grant execute on function public.record_mj(text, text) to authenticated;

-- Consultation (SQL Editor seulement) : le classement de chaque mini-jeu. Un profil = une ligne (son meilleur score et son meilleur temps) ;
-- les ex æquo ont le même rang. Jeux à score : rang_score ; jeux à temps : rang_temps. Exemple : select * from mj_classement where jeu = 'chiffres' order by rang_score;
create or replace view public.mj_classement with (security_invoker = false) as
  with m as (
    select p.jeu, p.user_id, p.joueur_id, max(p.score) as meilleur_score, min(p.temps_ms) as meilleur_temps_ms, count(*) as parties
    from public.mj_parties p group by p.jeu, p.user_id, p.joueur_id)
  select m.jeu, pr.pseudo as pseudo_compte, j.nom as profil, m.meilleur_score, m.meilleur_temps_ms, m.parties,
    case when m.meilleur_score is not null then rank() over (partition by m.jeu order by m.meilleur_score desc nulls last) end as rang_score,
    case when m.meilleur_temps_ms is not null then rank() over (partition by m.jeu order by m.meilleur_temps_ms asc nulls last) end as rang_temps
  from m
  left join public.profils pr on pr.user_id = m.user_id
  left join public.profils_joueurs j on j.user_id = m.user_id and j.joueur_id = m.joueur_id;
revoke all on public.mj_classement from public, anon, authenticated;
