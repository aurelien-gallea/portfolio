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
export const journee = (mdp, jour) => rpc('repas_journee', { mdp, jour });
export const enregistrerMenu = (mdp, jour, texte) => rpc('repas_menu', { mdp, jour, texte });
export const commander = (mdp, jour, nom, plats, note) => rpc('repas_commander', { mdp, jour, nom, plats, note });
export const supprimer = (mdp, id) => rpc('repas_supprimer', { mdp, id });
export const enregistrerTelephone = (mdp, telephone) => rpc('repas_telephone', { mdp, telephone });
