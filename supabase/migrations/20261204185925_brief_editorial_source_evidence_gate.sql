create or replace function public.brief_editorial_locality(p_city text,p_title text,p_excerpt text,p_category text,p_url text)
returns smallint language plpgsql stable security invoker set search_path=pg_catalog,public as $$
declare
  h text := coalesce(p_title,''); e text := left(coalesce(p_excerpt,''),1600); u text := coalesce(p_url,'');
  core text := '\m(lake geneva|geneva lake|williams bay|fontana|53147|53125|53191|riviera|big foot beach|flat iron park|grand geneva|abbey resort|pier 290|baker house|geneva tap house|topsy turvy|yerkes|gallery 223|simple cafe|hillmoor|badger high school)\M';
  county text := '\m(walworth|delavan|elkhorn|town of linn|bloomfield|darien|east troy|lake como|powers lake|genoa city|pell lake|lyons|whitewater)\M';
  outside_area text := '\m(milwaukee|mcts|racine|kenosha|madison|chicago|waukesha|green bay|appleton|oshkosh|janesville|beloit|rockford|brookfield|wauwatosa|fond du lac)\M';
begin
  if p_city is distinct from 'default' then return -1; end if;
  if h ~* core then return 1; end if;
  if h ~* county then return 2; end if;
  if h ~* outside_area then return 0; end if;
  if e ~* core then return 1; end if;
  if e ~* county then return 2; end if;
  -- A direct official local institution or venue is evidence; a publisher's
  -- regional feed, source name, generated summary and geo tag never are.
  if u ~* '^https?://(www\.)?(cityoflakegeneva\.gov|lakegenevawi\.gov|pier290\.com|lglibrary\.org|lakegenevaschools\.com|badger\.k12\.wi\.us|williamsbay\.org|vi\.fontana\.wi\.gov|downtownlakegeneva\.org)/' and p_category in ('civic','events','schools','dining','community','news','nightlife') then return 1; end if;
  if u ~* '^https?://(www\.)?visitlakegeneva\.com/' and p_category in ('events','dining','nightlife') then return 1; end if;
  return 0;
end $$;

create or replace function public.auto_hold_out_of_geo()
returns trigger language plpgsql security invoker set search_path=pg_catalog,public as $$
begin
  -- Do not suppress ingestion before source enrichment; publication is gated below.
  return new;
end $$;

create or replace function public.enforce_hyperlocal_gate()
returns trigger language plpgsql security invoker set search_path=pg_catalog,public as $$
declare tier smallint;
begin
  if new.status not in ('auto_published','published') or coalesce(new.source_type,'sourced') <> 'sourced' then return new; end if;
  if new.status='published' and new.reviewed_by is not null and new.reviewed_at is not null then return new; end if;
  tier := public.brief_editorial_locality(new.city_id,new.title,new.content,new.category,new.original_url);
  if tier=-1 then return new; end if;
  if tier=0 then
    new.status:='pending_review';
    new.geo_tier:=0;
    new.geo_label:=null;
    new.hold_reason:='editorial_no_source_locality';
    new.decision_path:=concat_ws(E'\n',nullif(new.decision_path,''),'editorial_gate_v3: local evidence required in source headline/excerpt or direct primary source');
    new.featured_in_later:=false;
    new.featured_rank:=null;
    new.featured_until:=null;
  else
    new.geo_tier:=tier;
    new.geo_label:=case tier when 1 then 'Lake Geneva' else 'Walworth County' end;
  end if;
  return new;
end $$;
