-- Commande du jour : base Supabase
-- À coller dans Supabase > SQL Editor, APRÈS avoir remplacé 'change-moi' par le mot de passe d'équipe.
-- Les tables sont fermées (RLS sans règle) : tout passe par les fonctions ci-dessous,
-- qui vérifient le mot de passe d'équipe côté serveur.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.repas_reglages (
  id int primary key default 1 check (id = 1),
  mdp_hash text not null,
  telephone text not null default ''
);

create table if not exists public.repas_menus (
  jour date primary key,
  texte text not null default '',
  maj_le timestamptz not null default now()
);

create table if not exists public.repas_commandes (
  id uuid primary key default gen_random_uuid(),
  jour date not null,
  nom text not null,
  plats jsonb not null default '[]'::jsonb,
  note text not null default '',
  maj_le timestamptz not null default now()
);
create unique index if not exists repas_commandes_jour_nom on public.repas_commandes (jour, lower(nom));

alter table public.repas_reglages enable row level security;
alter table public.repas_menus enable row level security;
alter table public.repas_commandes enable row level security;
revoke all on public.repas_reglages, public.repas_menus, public.repas_commandes from anon, authenticated;

-- Mot de passe d'équipe initial : REMPLACER 'change-moi' avant d'exécuter
insert into public.repas_reglages (id, mdp_hash)
values (1, extensions.crypt('change-moi', extensions.gen_salt('bf')))
on conflict (id) do nothing;

-- Contrôle du mot de passe (interne). Une erreur ralentie freine les essais en série.
create or replace function public.repas_controle(mdp text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not exists (select 1 from repas_reglages where mdp_hash = crypt(coalesce(mdp, ''), mdp_hash)) then
    perform pg_sleep(1);
    raise exception 'mot de passe incorrect' using errcode = '28P01';
  end if;
end $$;
revoke execute on function public.repas_controle(text) from public, anon, authenticated;

create or replace function public.repas_verifier(mdp text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform repas_controle(mdp);
  return true;
end $$;

create or replace function public.repas_journee(mdp text, jour date) returns json
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform repas_controle(mdp);
  return json_build_object(
    'menu', coalesce((select m.texte from repas_menus m where m.jour = repas_journee.jour), ''),
    'telephone', (select telephone from repas_reglages where id = 1),
    'commandes', coalesce((
      select json_agg(json_build_object('id', c.id, 'nom', c.nom, 'plats', c.plats, 'note', c.note, 'maj_le', c.maj_le) order by c.maj_le)
      from repas_commandes c where c.jour = repas_journee.jour
    ), '[]'::json)
  );
end $$;

create or replace function public.repas_menu(mdp text, jour date, texte text) returns void
language plpgsql security definer set search_path = public, extensions as $$
#variable_conflict use_column
begin
  perform repas_controle(mdp);
  if length(repas_menu.texte) > 4000 then raise exception 'menu trop long'; end if;
  insert into repas_menus (jour, texte) values (repas_menu.jour, repas_menu.texte)
  on conflict (jour) do update set texte = excluded.texte, maj_le = now();
end $$;

create or replace function public.repas_commander(mdp text, jour date, nom text, plats jsonb, note text) returns void
language plpgsql security definer set search_path = public, extensions as $$
#variable_conflict use_column
begin
  perform repas_controle(mdp);
  repas_commander.nom := btrim(repas_commander.nom);
  if length(repas_commander.nom) not between 1 and 40 then raise exception 'prénom invalide'; end if;
  if jsonb_typeof(repas_commander.plats) <> 'array' or jsonb_array_length(repas_commander.plats) > 15 then raise exception 'liste de plats invalide'; end if;
  if length(coalesce(repas_commander.note, '')) > 300 then raise exception 'note trop longue'; end if;
  insert into repas_commandes (jour, nom, plats, note)
  values (repas_commander.jour, repas_commander.nom, repas_commander.plats, coalesce(repas_commander.note, ''))
  on conflict (jour, lower(nom)) do update set nom = excluded.nom, plats = excluded.plats, note = excluded.note, maj_le = now();
  -- ménage : on ne garde que trois mois d'historique
  delete from repas_commandes c where c.jour < current_date - 90;
  delete from repas_menus m where m.jour < current_date - 90;
end $$;

create or replace function public.repas_supprimer(mdp text, id uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform repas_controle(mdp);
  delete from repas_commandes c where c.id = repas_supprimer.id;
end $$;

create or replace function public.repas_telephone(mdp text, telephone text) returns void
language plpgsql security definer set search_path = public, extensions as $$
#variable_conflict use_column
begin
  perform repas_controle(mdp);
  if length(repas_telephone.telephone) > 30 then raise exception 'numéro invalide'; end if;
  update repas_reglages set telephone = btrim(repas_telephone.telephone) where id = 1;
end $$;

-- Seules ces fonctions sont ouvertes à l'appli (utile si l'accès automatique aux nouveaux objets est désactivé)
grant usage on schema public to anon;
grant execute on function
  public.repas_verifier(text),
  public.repas_journee(text, date),
  public.repas_menu(text, date, text),
  public.repas_commander(text, date, text, jsonb, text),
  public.repas_supprimer(text, uuid),
  public.repas_telephone(text, text)
to anon;

-- Pour changer le mot de passe d'équipe plus tard, exécuter dans le SQL Editor :
-- update public.repas_reglages set mdp_hash = extensions.crypt('nouveau-mdp', extensions.gen_salt('bf')) where id = 1;
