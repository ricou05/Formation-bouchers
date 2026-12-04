-- =====================================================================
--  Formation Bouchers : HACCP en 2 niveaux (2026-11-29)
--  Niveau 1 = quiz photo d'origine, niveau 2 = cas pratiques (débloqué après le niveau 1).
--  À coller dans Supabase > SQL Editor > Run. Relançable sans risque.
-- =====================================================================

alter table public.haccp_completions add column if not exists niveau int not null default 1;
alter table public.haccp_completions drop constraint if exists haccp_niveau_valide;
alter table public.haccp_completions add constraint haccp_niveau_valide check (niveau in (1, 2));

-- Note recalculée par la base. (L'ancienne fonction à 2 paramètres reste pour le niveau 1.)
create or replace function public.enregistrer_haccp(p_nom text, p_reponses text[], p_niveau int)
returns public.haccp_completions language plpgsql security definer set search_path = public as $$
declare
  v_corrige text[];
  v_n int;
  v_score int := 0;
  v_ligne public.haccp_completions;
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  if trim(coalesce(p_nom, '')) = '' then raise exception 'Le nom est obligatoire'; end if;
  v_corrige := case p_niveau
    when 1 then array['B','A','B','B','A','B','B','B','B','B']
    when 2 then array['B','B','C','A','B','C','C','A','A','C']
  end;
  if v_corrige is null then raise exception 'Niveau inconnu'; end if;
  if p_niveau = 2 and not exists (select 1 from haccp_completions where employe_id = auth.uid() and niveau = 1 and passed) then
    raise exception 'Le niveau 1 doit être validé avant le niveau 2';
  end if;
  v_n := array_length(v_corrige, 1);
  if coalesce(array_length(p_reponses, 1), 0) <> v_n then raise exception 'Réponses incomplètes'; end if;
  for i in 1 .. v_n loop
    if upper(p_reponses[i]) = v_corrige[i] then v_score := v_score + 1; end if;
  end loop;
  insert into haccp_completions (employe_id, employee_name, niveau, score, total_questions, passed)
  values (auth.uid(), left(trim(p_nom), 120), p_niveau, v_score, v_n, v_score >= ceil(0.8 * v_n))
  returning * into v_ligne;
  return v_ligne;
end $$;
revoke all on function public.enregistrer_haccp(text, text[], int) from public, anon;
grant execute on function public.enregistrer_haccp(text, text[], int) to authenticated;

-- Email au gérant : indique le niveau
create or replace function public.notifier_haccp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform envoyer_email_gerants(
    format('%s %s : HACCP niveau %s, %s/%s', case when new.passed then '✅' else '❌' end, new.employee_name, new.niveau, new.score, new.total_questions),
    format('<div style="font-family:Arial,sans-serif;font-size:15px;color:#3a3532">'
      '<h2 style="color:#5a1f14;margin:0 0 12px">%s a terminé la formation HACCP (niveau %s)</h2>'
      '<p><b>Score :</b> %s/%s (%s %%)<br><b>Résultat :</b> %s<br><b>Date :</b> %s</p>'
      '<p><a href="https://formation-bouchers.vercel.app/gerant/haccp">Ouvrir le registre HACCP</a></p></div>',
      html_txt(new.employee_name), new.niveau, new.score, new.total_questions, round(100.0 * new.score / new.total_questions),
      case when new.passed then 'Validé ✅' else format('Non validé ❌ (minimum %s/%s)', ceil(0.8 * new.total_questions), new.total_questions) end,
      to_char(new.completed_at at time zone 'Europe/Paris', 'DD/MM/YYYY à HH24:MI')));
  return new;
end $$;
revoke all on function public.notifier_haccp() from public, anon, authenticated;
