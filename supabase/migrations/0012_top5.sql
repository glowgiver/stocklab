-- StockLab 0012: Top 5 beider Kurse (nur Pseudonym, Kurs, Depot-Rendite). Nur ASCII.
-- Kann einzeln in ein bestehendes Supabase-Projekt eingespielt werden, auch zweimal.

create or replace function top_five(p_round uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not can_see_round(p_round) then raise exception 'forbidden'; end if;
  return (
    with pf as (
      select m.course, m.pseudonym, p.id, p.cash, r.starting_capital
        from rounds r
        join class_members m on m.class_id = r.class_id and m.course is not null
        join portfolios p on p.round_id = r.id and p.student_id = m.student_id
       where r.id = p_round
         and exists (select 1 from orders o where o.portfolio_id = p.id and o.status = 'executed')
    ), pos as (
      select pf.course, pf.pseudonym,
             (pf.cash + coalesce(sum(h.quantity * coalesce(lp.close, h.avg_cost)), 0)
               - pf.starting_capital) / pf.starting_capital * 100 as ret
        from pf
        left join holdings h on h.portfolio_id = pf.id and h.quantity > 0
        left join lateral (
          select d.close from daily_prices d
           where d.asset_id = h.asset_id and d.market = round_market(p_round)
           order by d.price_date desc limit 1) lp on true
       group by pf.course, pf.pseudonym, pf.id, pf.cash, pf.starting_capital
    ), top as (
      select course, pseudonym, ret from pos order by ret desc, pseudonym limit 5
    )
    select coalesce(jsonb_agg(jsonb_build_object(
             'pseudonym', pseudonym, 'course', course, 'return_portfolio', round(ret, 2)
           ) order by ret desc, pseudonym), '[]'::jsonb)
      from top
  );
end $$;

revoke execute on function top_five(uuid) from public, anon;
grant execute on function top_five(uuid) to authenticated, service_role;
