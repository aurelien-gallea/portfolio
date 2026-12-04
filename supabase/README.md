# Commande du jour : mise en route de Supabase

1. Créer un compte et un projet gratuit sur https://supabase.com (région Europe, ex. Paris ou Francfort).
2. Ouvrir **SQL Editor**, coller `commande-du-jour.sql`, remplacer `'change-moi'` par le mot de passe d'équipe, puis **Run**.
3. Dans **Project Settings > API** (ou **API Keys**), récupérer :
   - l'URL du projet (`https://xxxx.supabase.co`)
   - la clé publique `anon` (ou « publishable »). Elle est faite pour être publique : sans le mot de passe, elle ne donne accès à rien.
4. En local, ajouter au fichier `.env` :
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=la-cle-anon
   ```
5. Sur GitHub : **Settings > Secrets and variables > Actions**, créer les secrets `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` avec les mêmes valeurs, puis relancer le déploiement.

Changer le mot de passe plus tard (SQL Editor) :
```sql
update public.repas_reglages set mdp_hash = extensions.crypt('nouveau-mdp', extensions.gen_salt('bf')) where id = 1;
```

À noter : un projet Supabase gratuit est mis en pause après 7 jours sans aucune requête ; avec une utilisation chaque jour de semaine, ça n'arrive pas.

## Une équipe par resto (décembre 2026)

Exécuter une fois `migration-equipes-par-resto.sql` dans le SQL Editor : chaque resto a alors, chaque jour,
son menu, sa personne qui passe la commande et ses commandes. Les commandes déjà saisies sont reprises.

## Commande envoyée (décembre 2026)

Exécuter une fois `migration-commande-envoyee.sql` : quand le SMS part, toute l'équipe voit
« Commande passée à 11h42 par … » sur l'onglet du resto.
