-- StockLab 0009: Schueler entfernen (nur ASCII, damit beim Kopieren nichts kaputtgeht)
-- Kann einzeln in ein bestehendes Supabase-Projekt eingespielt werden.

-- Pseudonymliste jetzt mit Anzahl der Entscheidungen (bestimmt, wie streng bestaetigt wird).
create or replace function class_students(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_teacher_of_class(p_class) then raise exception 'forbidden'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
            'student_id', m.student_id, 'pseudonym', m.pseudonym,
            'decisions', (select count(*) from decisions d where d.student_id = m.student_id)
          ) order by lower(m.pseudonym)), '[]'::jsonb)
            from class_members m where m.class_id = p_class);
end $$;

-- Entfernt eine Schuelerin / einen Schueler der EIGENEN Klasse vollstaendig: Konto, Depots,
-- Entscheidungen, Reflexionen, Feedback. Das Pseudonym wird wieder frei.
-- Hat die Person schon Entscheidungen, muss das Pseudonym als Bestaetigung angegeben werden.
create or replace function remove_student(p_student uuid, p_confirm text default null) returns void
language plpgsql security definer set search_path = public as $$
declare v_pseudonym text;
begin
  select m.pseudonym into v_pseudonym
    from class_members m
    join classes c on c.id = m.class_id
    join profiles p on p.user_id = m.student_id
   where m.student_id = p_student and c.teacher_id = auth.uid() and p.role = 'student';
  if v_pseudonym is null then raise exception 'forbidden'; end if;

  if exists (select 1 from decisions where student_id = p_student)
     and (p_confirm is null or btrim(p_confirm) <> v_pseudonym) then
    raise exception 'invalid_confirmation';
  end if;

  perform set_config('stocklab.reset', 'on', true);          -- nur diese Transaktion
  delete from decisions where student_id = p_student;
  delete from portfolios where student_id = p_student;
  delete from class_members where student_id = p_student;
  delete from auth.users where id = p_student;               -- loescht auch das Profil
  perform set_config('stocklab.reset', 'off', true);
end $$;

revoke execute on function class_students(uuid), remove_student(uuid, text) from public, anon;
grant execute on function class_students(uuid), remove_student(uuid, text) to authenticated, service_role;
