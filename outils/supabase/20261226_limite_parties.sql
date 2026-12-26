-- Audit de sécurité M1, court terme (26/12/2026) : freine l'envoi de scores en boucle depuis la console.
-- Au-delà de 20 parties par minute ou 500 par 24 h pour un compte (tous profils réunis), la partie n'est pas enregistrée ;
-- le jeu n'affiche pas d'erreur. Rythme réel le 26/12/2026 : 3 par minute et 37 par jour au plus.
-- Limite connue : un score inventé mais plausible passe encore ; seul un calcul du score par le serveur l'empêcherait (avec C2).
create index if not exists mj_parties_rythme on public.mj_parties (user_id, cree_le desc);
create index if not exists quiz_parties_rythme on public.quiz_parties (user_id, cree_le desc);
create index if not exists reperes_parties_rythme on public.reperes_parties (user_id, cree_le desc);
create or replace function public.limiter_parties()
returns trigger language plpgsql security definer set search_path = '' as $f$
declare v_minute integer; v_jour integer;
begin
  execute format('select count(*) filter (where cree_le > now() - interval ''1 minute''), count(*) from public.%I where user_id = $1 and cree_le > now() - interval ''24 hours''', tg_table_name)
    into v_minute, v_jour using new.user_id;
  if v_minute >= 20 or v_jour >= 500 then return null; end if;
  return new;
end
$f$;
revoke all on function public.limiter_parties() from public, anon, authenticated;
create or replace trigger limiter_avant_mj before insert on public.mj_parties for each row execute function public.limiter_parties();
create or replace trigger limiter_avant_quiz before insert on public.quiz_parties for each row execute function public.limiter_parties();
create or replace trigger limiter_avant_reperes before insert on public.reperes_parties for each row execute function public.limiter_parties();
