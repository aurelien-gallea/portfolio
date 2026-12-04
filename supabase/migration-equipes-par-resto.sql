-- Commande du jour : une équipe par resto
-- À exécuter UNE fois dans Supabase > SQL Editor, après commande-du-jour.sql.
-- Chaque jour, chaque resto a son menu, sa personne qui passe la commande et ses commandes ;
-- une même personne peut commander dans plusieurs restos.

-- 1. Menus : un par jour ET par resto, avec la personne qui s'occupe de la commande
alter table public.repas_menus add column if not exists resto text not null default '';
alter table public.repas_menus add column if not exists responsable text not null default '';

-- reprise des menus déjà saisis : « #resto:… » et « #responsable:… » passent dans leurs colonnes
update public.repas_menus
set resto = substring(texte from '^#resto:(\w+)'),
    responsable = coalesce(btrim(substring(texte from '\n#responsable:([^\n]*)')), '')
where resto = '' and texte ~ '^#resto:';
update public.repas_menus
set texte = regexp_replace(texte, '^#resto:[^\n]*\n?(#responsable:[^\n]*\n?)?', '')
where texte ~ '^#resto:';
update public.repas_menus
set resto = case when texte ~* 'pizza|khachapur' then 'habbet' else 'quanta' end
where resto = '';

alter table public.repas_menus drop constraint if exists repas_menus_pkey;
alter table public.repas_menus add primary key (jour, resto);

-- 2. Commandes : une par personne ET par resto
alter table public.repas_commandes add column if not exists resto text not null default '';
update public.repas_commandes c set resto = m.resto
from public.repas_menus m
where c.resto = '' and m.jour = c.jour;
update public.repas_commandes set resto = 'quanta' where resto = '';

drop index if exists public.repas_commandes_jour_nom;
create unique index if not exists repas_commandes_jour_resto_nom on public.repas_commandes (jour, resto, lower(nom));

-- 3. Fonctions de l'appli (les anciennes, à un seul resto, sont retirées)
drop function if exists public.repas_journee(text, date);
drop function if exists public.repas_menu(text, date, text);
drop function if exists public.repas_commander(text, date, text, jsonb, text);
drop function if exists public.repas_telephone(text, text);

create or replace function public.repas_jour(mdp text, jour date) returns json
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform repas_controle(mdp);
  return json_build_object(
    'restos', coalesce((
      select json_agg(json_build_object('resto', m.resto, 'menu', m.texte, 'responsable', m.responsable))
      from repas_menus m where m.jour = repas_jour.jour
    ), '[]'::json),
    'commandes', coalesce((
      select json_agg(json_build_object('id', c.id, 'resto', c.resto, 'nom', c.nom, 'plats', c.plats, 'note', c.note, 'maj_le', c.maj_le) order by c.maj_le)
      from repas_commandes c where c.jour = repas_jour.jour
    ), '[]'::json)
  );
end $$;

create or replace function public.repas_menu_resto(mdp text, jour date, resto text, texte text) returns void
language plpgsql security definer set search_path = public, extensions as $$
#variable_conflict use_column
begin
  perform repas_controle(mdp);
  if repas_menu_resto.resto !~ '^[a-z0-9_-]{1,30}$' then raise exception 'resto invalide'; end if;
  if length(repas_menu_resto.texte) > 6000 then raise exception 'menu trop long'; end if;
  insert into repas_menus (jour, resto, texte) values (repas_menu_resto.jour, repas_menu_resto.resto, repas_menu_resto.texte)
  on conflict (jour, resto) do update set texte = excluded.texte, maj_le = now();
end $$;

-- Prise de main atomique : renvoie le nom de la personne qui s'occupe de la commande après l'appel.
-- Sans « forcer », on ne passe pas devant quelqu'un qui s'en occupe déjà. qui = '' : on laisse la main.
create or replace function public.repas_responsable(mdp text, jour date, resto text, qui text, forcer boolean) returns text
language plpgsql security definer set search_path = public, extensions as $$
#variable_conflict use_column
declare
  actuel text;
begin
  perform repas_controle(mdp);
  if repas_responsable.resto !~ '^[a-z0-9_-]{1,30}$' then raise exception 'resto invalide'; end if;
  repas_responsable.qui := btrim(coalesce(repas_responsable.qui, ''));
  if length(repas_responsable.qui) > 40 then raise exception 'prénom invalide'; end if;

  insert into repas_menus (jour, resto) values (repas_responsable.jour, repas_responsable.resto)
  on conflict (jour, resto) do nothing;
  select m.responsable into actuel from repas_menus m
  where m.jour = repas_responsable.jour and m.resto = repas_responsable.resto
  for update;

  if repas_responsable.qui <> '' and actuel <> '' and lower(actuel) <> lower(repas_responsable.qui) and not repas_responsable.forcer then
    return actuel;
  end if;
  update repas_menus m set responsable = repas_responsable.qui
  where m.jour = repas_responsable.jour and m.resto = repas_responsable.resto;
  return repas_responsable.qui;
end $$;

create or replace function public.repas_commander_resto(mdp text, jour date, resto text, nom text, plats jsonb, note text) returns void
language plpgsql security definer set search_path = public, extensions as $$
#variable_conflict use_column
begin
  perform repas_controle(mdp);
  if repas_commander_resto.resto !~ '^[a-z0-9_-]{1,30}$' then raise exception 'resto invalide'; end if;
  repas_commander_resto.nom := btrim(repas_commander_resto.nom);
  if length(repas_commander_resto.nom) not between 1 and 40 then raise exception 'prénom invalide'; end if;
  if jsonb_typeof(repas_commander_resto.plats) <> 'array' or jsonb_array_length(repas_commander_resto.plats) > 15 then raise exception 'liste de plats invalide'; end if;
  if length(coalesce(repas_commander_resto.note, '')) > 300 then raise exception 'note trop longue'; end if;
  insert into repas_commandes (jour, resto, nom, plats, note)
  values (repas_commander_resto.jour, repas_commander_resto.resto, repas_commander_resto.nom, repas_commander_resto.plats, coalesce(repas_commander_resto.note, ''))
  on conflict (jour, resto, lower(nom)) do update set nom = excluded.nom, plats = excluded.plats, note = excluded.note, maj_le = now();
  -- ménage : on ne garde que trois mois d'historique
  delete from repas_commandes c where c.jour < current_date - 90;
  delete from repas_menus m where m.jour < current_date - 90;
end $$;

grant execute on function
  public.repas_jour(text, date),
  public.repas_menu_resto(text, date, text, text),
  public.repas_responsable(text, date, text, text, boolean),
  public.repas_commander_resto(text, date, text, text, jsonb, text)
to anon;
