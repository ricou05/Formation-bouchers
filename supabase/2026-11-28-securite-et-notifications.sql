-- =====================================================================
--  Formation Bouchers : renforcement sécurité + email au gérant à chaque test
--  (2026-11-28). À coller dans Supabase > SQL Editor > Run. Relançable sans risque.
-- =====================================================================

-- 1) Fonctions : search_path figé (alerte « Function Search Path Mutable »)
alter function public.normaliser(text) set search_path = public;
alter function public.mot_de_passe_pin(text) set search_path = public;

-- 2) est_gerant() n'a pas à être appelable sans connexion
revoke all on function public.est_gerant() from public, anon;
grant execute on function public.est_gerant() to authenticated;

-- 3) HACCP : la note est calculée côté serveur (un employé ne peut plus inscrire un faux score)
create or replace function public.enregistrer_haccp(p_nom text, p_reponses text[])
returns public.haccp_completions language plpgsql security definer set search_path = public as $$
declare
  -- Corrigé du quiz photo (questions 1 à 10, fichier d'Éric du 2026-11-28)
  v_corrige constant text[] := array['B','A','B','B','A','B','B','B','B','B'];
  v_score int := 0;
  v_ligne public.haccp_completions;
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  if trim(coalesce(p_nom, '')) = '' then raise exception 'Le nom est obligatoire'; end if;
  if coalesce(array_length(p_reponses, 1), 0) <> array_length(v_corrige, 1) then raise exception 'Réponses incomplètes'; end if;
  for i in 1 .. array_length(v_corrige, 1) loop
    if upper(p_reponses[i]) = v_corrige[i] then v_score := v_score + 1; end if;
  end loop;
  insert into haccp_completions (employe_id, employee_name, score, total_questions, passed)
  values (auth.uid(), left(trim(p_nom), 120), v_score, array_length(v_corrige, 1), v_score >= 8)
  returning * into v_ligne;
  return v_ligne;
end $$;
revoke all on function public.enregistrer_haccp(text, text[]) from public, anon;
grant execute on function public.enregistrer_haccp(text, text[]) to authenticated;
revoke insert on public.haccp_completions from authenticated;
drop policy if exists haccp_insert on public.haccp_completions;

-- 4) Email au gérant à chaque test terminé (modules, test complet, HACCP) via Resend
create extension if not exists pg_net;

create or replace function public.envoyer_email_gerants(p_sujet text, p_html text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare
  v_cle text;
  v_dest text[];
begin
  select decrypted_secret into v_cle from vault.decrypted_secrets where name = 'resend_api_key' limit 1;
  if v_cle is null then return; end if; -- pas de clé : pas d'email, le test est quand même enregistré
  select array_agg(login_email) into v_dest from employes
  where role = 'gerant' and actif and login_email not like 'emp-%@formation-bouchers.app';
  if v_dest is null then return; end if;
  perform net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_cle, 'Content-Type', 'application/json'),
    body := jsonb_build_object('from', 'Formation Bouchers <onboarding@resend.dev>', 'to', to_jsonb(v_dest),
                               'subject', p_sujet, 'html', p_html)
  );
exception when others then
  raise warning 'Email gérant non envoyé : %', sqlerrm; -- ne bloque jamais l'enregistrement du test
end $$;
revoke all on function public.envoyer_email_gerants(text, text) from public, anon, authenticated;

create or replace function public.html_txt(t text) returns text language sql immutable set search_path = public as $$
  select replace(replace(replace(coalesce(t, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;');
$$;

create or replace function public.notifier_test() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_prenom text;
  v_titre text;
begin
  if new.type = 'rattrapage' then return new; end if;
  select prenom into v_prenom from employes where id = new.employe_id;
  v_titre := case when new.type = 'complet' then 'Test complet' else 'Test ' || coalesce(new.module, '') end;
  perform envoyer_email_gerants(
    format('%s %s : %s/20 %s', case when new.valide then '✅' else '❌' end, v_prenom, regexp_replace(to_char(new.note_sur_20, 'FM990.0'), '\.0$', ''), v_titre),
    format('<div style="font-family:Arial,sans-serif;font-size:15px;color:#3a3532">'
      '<h2 style="color:#5a1f14;margin:0 0 12px">%s a terminé un test</h2>'
      '<p><b>Test :</b> %s<br><b>Note :</b> %s/20 (%s bonnes réponses sur %s)<br><b>Seuil :</b> %s/20<br>'
      '<b>Résultat :</b> %s<br><b>Durée :</b> %s min<br><b>Date :</b> %s</p>'
      '<p><a href="https://formation-bouchers.vercel.app/gerant">Ouvrir le tableau de bord</a></p></div>',
      html_txt(v_prenom), html_txt(v_titre), regexp_replace(to_char(new.note_sur_20, 'FM990.0'), '\.0$', ''), new.nb_bonnes, new.nb_questions,
      regexp_replace(to_char(new.seuil, 'FM990.0'), '\.0$', ''), case when new.valide then 'Validé ✅' else 'Non validé ❌' end,
      greatest(1, round(new.duree_sec / 60.0)), to_char(new.fin at time zone 'Europe/Paris', 'DD/MM/YYYY à HH24:MI')));
  return new;
end $$;
drop trigger if exists tests_notifier on public.tests;
create trigger tests_notifier after insert on public.tests for each row execute function public.notifier_test();

create or replace function public.notifier_haccp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform envoyer_email_gerants(
    format('%s %s : HACCP %s/%s', case when new.passed then '✅' else '❌' end, new.employee_name, new.score, new.total_questions),
    format('<div style="font-family:Arial,sans-serif;font-size:15px;color:#3a3532">'
      '<h2 style="color:#5a1f14;margin:0 0 12px">%s a terminé la formation HACCP</h2>'
      '<p><b>Score :</b> %s/%s (%s %%)<br><b>Résultat :</b> %s<br><b>Date :</b> %s</p>'
      '<p><a href="https://formation-bouchers.vercel.app/gerant/haccp">Ouvrir le registre HACCP</a></p></div>',
      html_txt(new.employee_name), new.score, new.total_questions, round(100.0 * new.score / new.total_questions),
      case when new.passed then 'Validée ✅' else 'Non validée ❌ (minimum 8/10)' end,
      to_char(new.completed_at at time zone 'Europe/Paris', 'DD/MM/YYYY à HH24:MI')));
  return new;
end $$;
drop trigger if exists haccp_notifier on public.haccp_completions;
create trigger haccp_notifier after insert on public.haccp_completions for each row execute function public.notifier_haccp();

revoke all on function public.notifier_test() from public, anon, authenticated;
revoke all on function public.notifier_haccp() from public, anon, authenticated;
