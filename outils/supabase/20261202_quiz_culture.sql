-- Quiz « Culture générale » (demande du 02/12/2026, backlog ligne 627) : accepter matière « culture » / sous-matière « general »
-- dans quiz_parties. À appliquer au projet Supabase « ludo jeu » (migration « quiz_culture_generale ») ; sans effet sur les parties existantes.
alter table public.quiz_parties drop constraint quiz_parties_matiere_check;
alter table public.quiz_parties add constraint quiz_parties_matiere_check check (matiere in ('histoire', 'geographie', 'culture'));
alter table public.quiz_parties drop constraint quiz_parties_check2;
alter table public.quiz_parties add constraint quiz_parties_check2 check (
  (matiere = 'histoire' and sous_matiere in ('pre', 'ant', 'mag', 'ren', 'mod', 'xix', 'xx'))
  or (matiere = 'geographie' and sous_matiere in ('france', 'cartes', 'monde', 'nature'))
  or (matiere = 'culture' and sous_matiere = 'general'));
