// Accès à Supabase par simples appels HTTP aux fonctions SQL (voir supabase/commande-du-jour.sql)
// La clé « publishable » est publique par conception : sans le mot de passe d'équipe, elle n'ouvre rien
const URL_SUPABASE = (import.meta.env.VITE_SUPABASE_URL || 'https://stxokxjyvjdvduswoavn.supabase.co').replace(/\/(rest\/v1\/?)?$/, '');
const CLE = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_hkmDxRnuntLjJFnPKjvd5A_GuC0xlON';

export const configure = Boolean(URL_SUPABASE && CLE);

export class ErreurMdp extends Error {}

async function rpc(nom, params) {
  let reponse;
  try {
    reponse = await fetch(`${URL_SUPABASE}/rest/v1/rpc/${nom}`, {
      method: 'POST',
      headers: { apikey: CLE, 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
  } catch {
    throw new Error('Serveur injoignable, vérifie ta connexion.');
  }
  const texte = await reponse.text();
  let donnees = null;
  try {
    donnees = texte ? JSON.parse(texte) : null;
  } catch {
    donnees = texte;
  }
  if (!reponse.ok) {
    const message = donnees?.message || `Erreur ${reponse.status}`;
    if (donnees?.code === '28P01' || /mot de passe/i.test(message)) throw new ErreurMdp('Mot de passe incorrect.');
    throw new Error(message);
  }
  return donnees;
}

export const verifier = (mdp) => rpc('repas_verifier', { mdp });
// Toute la journée : menus et responsables de chaque resto, commandes de tout le monde
export const journee = (mdp, jour) => rpc('repas_jour', { mdp, jour });
export const enregistrerMenu = (mdp, jour, resto, texte) => rpc('repas_menu_resto', { mdp, jour, resto, texte });
export const commander = (mdp, jour, resto, nom, plats, note) => rpc('repas_commander_resto', { mdp, jour, resto, nom, plats, note });
export const supprimer = (mdp, id) => rpc('repas_supprimer', { mdp, id });
// Renvoie la personne qui s'occupe de la commande après l'appel (qui = '' : on laisse la main)
export const responsable = (mdp, jour, resto, qui, forcer = false) => rpc('repas_responsable', { mdp, jour, resto, qui, forcer });
// Le SMS est parti (envoye = true) ou finalement pas : l'heure est celle du serveur
export const envoye = (mdp, jour, resto, qui, envoye) => rpc('repas_envoye', { mdp, jour, resto, qui, envoye });
