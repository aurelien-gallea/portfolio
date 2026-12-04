-- Commande du jour : prévenir l'équipe quand le SMS est parti
-- À exécuter UNE fois dans Supabase > SQL Editor, après migration-equipes-par-resto.sql.
-- Chaque resto garde, chaque jour, l'heure d'envoi de la commande et qui l'a envoyée.

alter table public.repas_menus add column if not exists envoye_le timestamptz;
alter table public.repas_menus add column if not exists envoye_par text not null default '';

create or replace function public.repas_jour(mdp text, jour date) returns json
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform repas_controle(mdp);
  return json_build_object(
    'restos', coalesce((
      select json_agg(json_build_object(
        'resto', m.resto, 'menu', m.texte, 'responsable', m.responsable,
        'envoye_le', m.envoye_le, 'envoye_par', m.envoye_par
      ))
      from repas_menus m where m.jour = repas_jour.jour
    ), '[]'::json),
    'commandes', coalesce((
      select json_agg(json_build_object('id', c.id, 'resto', c.resto, 'nom', c.nom, 'plats', c.plats, 'note', c.note, 'maj_le', c.maj_le) order by c.maj_le)
      from repas_commandes c where c.jour = repas_jour.jour
    ), '[]'::json)
  );
end $$;

-- envoye = true : la commande vient de partir (heure du serveur) ; false : finalement pas envoyée
create or replace function public.repas_envoye(mdp text, jour date, resto text, qui text, envoye boolean) returns timestamptz
language plpgsql security definer set search_path = public, extensions as $$
#variable_conflict use_column
declare
  quand timestamptz := case when repas_envoye.envoye then now() end;
begin
  perform repas_controle(mdp);
  if repas_envoye.resto !~ '^[a-z0-9_-]{1,30}$' then raise exception 'resto invalide'; end if;
  repas_envoye.qui := btrim(coalesce(repas_envoye.qui, ''));
  if length(repas_envoye.qui) > 40 then raise exception 'prénom invalide'; end if;

  insert into repas_menus (jour, resto) values (repas_envoye.jour, repas_envoye.resto)
  on conflict (jour, resto) do nothing;
  update repas_menus m
  set envoye_le = quand, envoye_par = case when repas_envoye.envoye then repas_envoye.qui else '' end
  where m.jour = repas_envoye.jour and m.resto = repas_envoye.resto;
  return quand;
end $$;

grant execute on function public.repas_envoye(text, date, text, text, boolean) to anon;
