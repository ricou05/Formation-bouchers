-- =====================================================================
--  Formation Bouchers : schéma Supabase complet (tables, fonctions, RLS)
--  À coller tel quel dans Supabase > SQL Editor > New query > Run.
--  Le script peut être relancé sans risque.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
--  Tables
-- ---------------------------------------------------------------------
create table if not exists public.employes (
  id           uuid primary key references auth.users(id) on delete cascade,
  prenom       text not null,
  role         text not null default 'employe' check (role in ('employe','gerant')),
  actif        boolean not null default true,
  login_email  text not null,
  created_at   timestamptz not null default now()
);

create table if not exists public.questions (
  id            bigserial primary key,
  numero        integer unique,
  module        text not null check (module in ('Raclette','Fondue savoyarde','Fondue bourguignonne','Pierrade')),
  question      text not null,
  reponse_a     text not null,
  reponse_b     text not null,
  reponse_c     text,
  reponse_d     text,
  bonne_reponse char(1) not null check (bonne_reponse in ('A','B','C','D')),
  explication   text,
  type          text not null default 'QCM' check (type in ('QCM','Vrai / Faux','Calcul','Mise en situation')),
  niveau        text not null default 'Débutant' check (niveau in ('Débutant','Confirmé')),
  source        text,
  statut        text not null default 'Validée',
  actif         boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.tests (
  id            bigserial primary key,
  employe_id    uuid not null references public.employes(id) on delete cascade,
  type          text not null check (type in ('module','complet','rattrapage')),
  module        text,
  debut         timestamptz not null,
  fin           timestamptz not null default now(),
  duree_sec     integer not null default 0,
  nb_questions  integer not null,
  nb_bonnes     integer not null,
  note_sur_20   numeric(4,1) not null,
  seuil         numeric(4,1) not null,
  valide        boolean not null
);
create index if not exists tests_employe_idx on public.tests(employe_id, fin desc);

create table if not exists public.reponses_test (
  id              bigserial primary key,
  test_id         bigint not null references public.tests(id) on delete cascade,
  employe_id      uuid not null references public.employes(id) on delete cascade,
  question_id     bigint not null references public.questions(id) on delete cascade,
  module          text not null,
  ordre           integer not null,
  reponse_donnee  char(1),
  bonne_reponse   char(1) not null,
  correcte        boolean not null,
  temps_ms        integer not null default 0
);
create index if not exists reponses_test_idx on public.reponses_test(test_id);
create index if not exists reponses_emp_idx on public.reponses_test(employe_id, question_id);

create table if not exists public.revisions_planifiees (
  id                   bigserial primary key,
  employe_id           uuid not null references public.employes(id) on delete cascade,
  question_id          bigint not null references public.questions(id) on delete cascade,
  date_erreur          date not null default current_date,
  prochaine_date       date not null,
  bonnes_consecutives  integer not null default 0,
  terminee             boolean not null default false,
  updated_at           timestamptz not null default now(),
  unique (employe_id, question_id)
);

-- Paramètres globaux (seuil de validation, etc.)
create table if not exists public.parametres (
  cle    text primary key,
  valeur text not null
);
insert into public.parametres (cle, valeur) values ('seuil_validation', '15')
on conflict (cle) do nothing;

-- ---------------------------------------------------------------------
--  Fonctions utilitaires
-- ---------------------------------------------------------------------
create or replace function public.est_gerant()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from employes where id = auth.uid() and role = 'gerant' and actif);
$$;

create or replace function public.normaliser(t text)
returns text language sql immutable as $$
  select lower(translate(trim(coalesce(t,'')),
    'àâäáãåçéèêëíìîïñóòôöõúùûüýÿÀÂÄÁÃÅÇÉÈÊËÍÌÎÏÑÓÒÔÖÕÚÙÛÜÝ',
    'aaaaaaceeeeiiiinooooouuuuyyaaaaaaceeeeiiiinooooouuuuy'));
$$;

-- Mot de passe technique dérivé du PIN (doit rester identique côté app : src/lib/auth.ts)
create or replace function public.mot_de_passe_pin(p_pin text)
returns text language sql immutable as $$ select 'pin-' || p_pin || '-boucherie'; $$;

-- Écran de connexion : retrouve les comptes actifs correspondant à un prénom
create or replace function public.comptes_pour_prenom(p_prenom text)
returns table (login_email text) language sql stable security definer set search_path = public as $$
  select e.login_email from employes e
  where e.actif and e.role = 'employe' and normaliser(e.prenom) = normaliser(p_prenom);
$$;

-- Le gérant crée un employé (prénom + PIN à 4 chiffres)
create or replace function public.creer_employe(p_prenom text, p_pin text)
returns uuid language plpgsql security definer set search_path = public, extensions, auth as $$
declare
  v_id uuid := gen_random_uuid();
  v_email text := 'emp-' || replace(v_id::text, '-', '') || '@formation-bouchers.app';
begin
  if not est_gerant() then raise exception 'Réservé au gérant'; end if;
  if p_pin !~ '^[0-9]{4}$' then raise exception 'Le code PIN doit contenir 4 chiffres'; end if;
  if trim(coalesce(p_prenom,'')) = '' then raise exception 'Le prénom est obligatoire'; end if;
  if exists (
    select 1 from employes e join auth.users u on u.id = e.id
    where e.role = 'employe' and normaliser(e.prenom) = normaliser(p_prenom)
      and u.encrypted_password like '$2%'
      and u.encrypted_password = crypt(mot_de_passe_pin(p_pin), u.encrypted_password)
  ) then
    raise exception 'Un employé porte déjà ce prénom avec ce PIN : choisissez un autre PIN';
  end if;

  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    crypt(mot_de_passe_pin(p_pin), gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', jsonb_build_object('prenom', trim(p_prenom)), now(), now(),
    '', '', '', '');

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
    'email', now(), now(), now());

  insert into employes (id, prenom, role, login_email) values (v_id, trim(p_prenom), 'employe', v_email);
  return v_id;
end $$;

-- Le gérant change le PIN d'un employé
create or replace function public.changer_pin(p_employe uuid, p_pin text)
returns void language plpgsql security definer set search_path = public, extensions, auth as $$
begin
  if not est_gerant() then raise exception 'Réservé au gérant'; end if;
  if p_pin !~ '^[0-9]{4}$' then raise exception 'Le code PIN doit contenir 4 chiffres'; end if;
  update auth.users set encrypted_password = crypt(mot_de_passe_pin(p_pin), gen_salt('bf')), updated_at = now()
  where id = p_employe and id in (select id from employes where role = 'employe');
end $$;

-- Enregistre un test : la correction est calculée côté serveur,
-- puis les révisions J+3 / J+7 sont planifiées.
-- p_reponses : [{ "question_id": 12, "reponse": "B", "temps_ms": 8400, "ordre": 1 }, ...]
create or replace function public.enregistrer_test(p_type text, p_module text, p_debut timestamptz, p_reponses jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_emp uuid := auth.uid();
  v_test bigint;
  v_total int;
  v_bonnes int;
  v_seuil numeric := coalesce((select valeur::numeric from parametres where cle = 'seuil_validation'), 15);
  v_note numeric;
  r record;
begin
  if v_emp is null or not exists (select 1 from employes where id = v_emp and actif) then
    raise exception 'Non connecté';
  end if;
  if p_type not in ('module','complet','rattrapage') then raise exception 'Type de test inconnu'; end if;

  create temp table _rep on commit drop as
    select (x->>'question_id')::bigint as question_id,
           nullif(upper(x->>'reponse'), '') as reponse,
           coalesce((x->>'temps_ms')::int, 0) as temps_ms,
           coalesce((x->>'ordre')::int, 0) as ordre,
           q.module, q.bonne_reponse
    from jsonb_array_elements(p_reponses) x
    join questions q on q.id = (x->>'question_id')::bigint;

  select count(*), count(*) filter (where reponse = bonne_reponse) into v_total, v_bonnes from _rep;
  if v_total = 0 then raise exception 'Aucune réponse'; end if;
  v_note := round(v_bonnes::numeric * 20 / v_total, 1);

  insert into tests (employe_id, type, module, debut, fin, duree_sec, nb_questions, nb_bonnes, note_sur_20, seuil, valide)
  values (v_emp, p_type, p_module, p_debut, now(), greatest(0, extract(epoch from now() - p_debut))::int,
          v_total, v_bonnes, v_note, v_seuil, v_note >= v_seuil)
  returning id into v_test;

  insert into reponses_test (test_id, employe_id, question_id, module, ordre, reponse_donnee, bonne_reponse, correcte, temps_ms)
  select v_test, v_emp, question_id, module, ordre, reponse, bonne_reponse, coalesce(reponse = bonne_reponse, false), temps_ms
  from _rep;

  -- Le quiz de rattrapage immédiat ne compte pas pour la répétition espacée
  if p_type <> 'rattrapage' then
    for r in select * from _rep loop
      if coalesce(r.reponse = r.bonne_reponse, false) then
        update revisions_planifiees
           set bonnes_consecutives = bonnes_consecutives + 1,
               terminee = (bonnes_consecutives + 1) >= 2,
               prochaine_date = greatest(date_erreur + 7, current_date + 1),
               updated_at = now()
         where employe_id = v_emp and question_id = r.question_id and not terminee;
      else
        insert into revisions_planifiees (employe_id, question_id, date_erreur, prochaine_date, bonnes_consecutives, terminee)
        values (v_emp, r.question_id, current_date, current_date + 3, 0, false)
        on conflict (employe_id, question_id) do update
          set date_erreur = current_date, prochaine_date = current_date + 3,
              bonnes_consecutives = 0, terminee = false, updated_at = now();
      end if;
    end loop;
  end if;

  return v_test;
end $$;

-- Pour démarrer : promouvoir un compte Supabase (créé dans Authentication > Users) en gérant
-- Utilisation (dans le SQL Editor) : select public.promouvoir_gerant('vous@exemple.fr', 'Éric');
create or replace function public.promouvoir_gerant(p_email text, p_prenom text default 'Gérant')
returns void language plpgsql security definer set search_path = public, auth as $$
declare v_id uuid;
begin
  select id into v_id from auth.users where lower(email) = lower(p_email);
  if v_id is null then raise exception 'Aucun utilisateur avec cet e-mail'; end if;
  insert into employes (id, prenom, role, login_email) values (v_id, p_prenom, 'gerant', p_email)
  on conflict (id) do update set role = 'gerant', actif = true;
end $$;

-- Droits d'exécution
revoke all on function public.promouvoir_gerant(text, text) from public, anon, authenticated;
revoke all on function public.creer_employe(text, text) from public, anon;
revoke all on function public.changer_pin(uuid, text) from public, anon;
revoke all on function public.enregistrer_test(text, text, timestamptz, jsonb) from public, anon;
grant execute on function public.comptes_pour_prenom(text) to anon, authenticated;
grant execute on function public.creer_employe(text, text) to authenticated;
grant execute on function public.changer_pin(uuid, text) to authenticated;
grant execute on function public.enregistrer_test(text, text, timestamptz, jsonb) to authenticated;
grant execute on function public.est_gerant() to authenticated;

-- ---------------------------------------------------------------------
--  Sécurité RLS
-- ---------------------------------------------------------------------
alter table public.employes             enable row level security;
alter table public.questions            enable row level security;
alter table public.tests                enable row level security;
alter table public.reponses_test        enable row level security;
alter table public.revisions_planifiees enable row level security;
alter table public.parametres           enable row level security;

-- employes : chacun voit sa fiche, le gérant voit et modifie tout
drop policy if exists employes_select on public.employes;
create policy employes_select on public.employes for select to authenticated
  using (id = auth.uid() or public.est_gerant());
drop policy if exists employes_update on public.employes;
create policy employes_update on public.employes for update to authenticated
  using (public.est_gerant()) with check (public.est_gerant());

-- questions : lecture par tout employé connecté (questions actives), écriture réservée au gérant
drop policy if exists questions_select on public.questions;
create policy questions_select on public.questions for select to authenticated
  using (actif or public.est_gerant()
         or exists (select 1 from public.reponses_test r where r.question_id = questions.id and r.employe_id = auth.uid()));
drop policy if exists questions_insert on public.questions;
create policy questions_insert on public.questions for insert to authenticated
  with check (public.est_gerant());
drop policy if exists questions_update on public.questions;
create policy questions_update on public.questions for update to authenticated
  using (public.est_gerant()) with check (public.est_gerant());
drop policy if exists questions_delete on public.questions;
create policy questions_delete on public.questions for delete to authenticated
  using (public.est_gerant());

-- tests, réponses, révisions : un employé ne voit que les siens ; écriture via enregistrer_test()
drop policy if exists tests_select on public.tests;
create policy tests_select on public.tests for select to authenticated
  using (employe_id = auth.uid() or public.est_gerant());
drop policy if exists reponses_select on public.reponses_test;
create policy reponses_select on public.reponses_test for select to authenticated
  using (employe_id = auth.uid() or public.est_gerant());
drop policy if exists revisions_select on public.revisions_planifiees;
create policy revisions_select on public.revisions_planifiees for select to authenticated
  using (employe_id = auth.uid() or public.est_gerant());

-- paramètres : lecture par tous les connectés, modification par le gérant
drop policy if exists parametres_select on public.parametres;
create policy parametres_select on public.parametres for select to authenticated using (true);
drop policy if exists parametres_update on public.parametres;
create policy parametres_update on public.parametres for update to authenticated
  using (public.est_gerant()) with check (public.est_gerant());

-- Droits d'accès aux tables via l'API (les règles RLS ci-dessus filtrent les lignes)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke all on all tables in schema public from anon;

-- ---------------------------------------------------------------------
--  Formation HACCP : registre des passages du quiz photo (ajout 2026-11-28)
-- ---------------------------------------------------------------------
create table if not exists public.haccp_completions (
  id               bigint generated always as identity primary key,
  employe_id       uuid references public.employes(id) on delete set null default auth.uid(),
  employee_name    text not null,
  score            integer not null check (score >= 0),
  total_questions  integer not null check (total_questions > 0),
  passed           boolean not null,
  completed_at     timestamptz not null default now()
);
create index if not exists haccp_completions_employe on public.haccp_completions (employe_id, completed_at desc);
alter table public.haccp_completions enable row level security;
drop policy if exists haccp_select on public.haccp_completions;
create policy haccp_select on public.haccp_completions for select to authenticated
  using (employe_id = auth.uid() or public.est_gerant());
drop policy if exists haccp_insert on public.haccp_completions;
create policy haccp_insert on public.haccp_completions for insert to authenticated
  with check (employe_id = auth.uid());
drop policy if exists haccp_delete on public.haccp_completions;
create policy haccp_delete on public.haccp_completions for delete to authenticated
  using (public.est_gerant());
grant select, insert, delete on public.haccp_completions to authenticated;
