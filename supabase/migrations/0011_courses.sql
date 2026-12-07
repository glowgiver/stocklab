-- StockLab 0011: zwei Kurse in einer Klasse + anonymer Kursvergleich. Nur ASCII.
-- Kann einzeln in ein bestehendes Supabase-Projekt eingespielt werden, auch zweimal.

alter table class_members add column if not exists course text check (course in ('A','B'));

-- Einmalige Zuordnung der ersten beiden Kurse nach Beitrittstag (A = 3.12., B = 4.12.2026).
update class_members set course = 'A' where course is null and (created_at at time zone 'Europe/Berlin')::date = date '2026-12-03';
update class_members set course = 'B' where course is null and (created_at at time zone 'Europe/Berlin')::date = date '2026-12-04';

create or replace function class_students(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_teacher_of_class(p_class) then raise exception 'forbidden'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
            'student_id', m.student_id, 'pseudonym', m.pseudonym, 'course', m.course,
            'decisions', (select count(*) from decisions d where d.student_id = m.student_id)
          ) order by lower(m.pseudonym)), '[]'::jsonb)
            from class_members m where m.class_id = p_class);
end $$;

create or replace function teacher_set_course(p_student uuid, p_course text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update class_members m set course = nullif(p_course, '')
    from classes c
   where m.student_id = p_student and c.id = m.class_id and c.teacher_id = auth.uid();
  if not found then raise exception 'forbidden'; end if;
end $$;

-- Nur Durchschnitte je Kurs, nie Einzelwerte. Gezaehlt wird, wer mindestens eine Order ausgefuehrt hat.
-- Unter 3 Personen werden keine Zahlen gezeigt.
create or replace function course_comparison(p_round uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not can_see_round(p_round) then raise exception 'forbidden'; end if;
  return (
    with pf as (
      select m.course, p.id, p.cash, r.starting_capital
        from rounds r
        join class_members m on m.class_id = r.class_id and m.course is not null
        join portfolios p on p.round_id = r.id and p.student_id = m.student_id
       where r.id = p_round
         and exists (select 1 from orders o where o.portfolio_id = p.id and o.status = 'executed')
    ), pos as (
      select pf.course, pf.id, pf.cash, pf.starting_capital,
             coalesce(sum(h.quantity * h.avg_cost), 0) as cost,
             coalesce(sum(h.quantity * coalesce(lp.close, h.avg_cost)), 0) as value
        from pf
        left join holdings h on h.portfolio_id = pf.id and h.quantity > 0
        left join lateral (
          select d.close from daily_prices d
           where d.asset_id = h.asset_id and d.market = round_market(p_round)
           order by d.price_date desc limit 1) lp on true
       group by pf.course, pf.id, pf.cash, pf.starting_capital
    ), agg as (
      select course, count(*) as n,
             avg((value - cost) / nullif(cost, 0)) * 100 as on_invested,
             avg((cash + value - starting_capital) / starting_capital) * 100 as on_portfolio,
             avg(value / nullif(cash + value, 0)) * 100 as invested_share
        from pos group by course
    )
    select coalesce(jsonb_agg(jsonb_build_object(
             'course', course, 'students', n,
             'return_invested', case when n >= 3 then round(on_invested, 2) end,
             'return_portfolio', case when n >= 3 then round(on_portfolio, 2) end,
             'invested_share', case when n >= 3 then round(invested_share, 0) end
           ) order by course), '[]'::jsonb)
      from agg
  );
end $$;

revoke execute on function class_students(uuid), teacher_set_course(uuid, text), course_comparison(uuid) from public, anon;
grant execute on function class_students(uuid), teacher_set_course(uuid, text), course_comparison(uuid) to authenticated, service_role;
