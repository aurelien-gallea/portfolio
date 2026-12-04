// Date du jour à Paris au format AAAA-MM-JJ
export function aujourdhui(date = new Date()) {
  return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(date);
}

export function decaler(jour, nbJours) {
  const d = new Date(`${jour}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + nbJours);
  return d.toISOString().slice(0, 10);
}

export function jourLisible(jour) {
  const texte = new Date(`${jour}T12:00:00Z`).toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
  });
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

const cle = (texte) => texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);

const SALUTATIONS = /^(bonjour|bonsoir|hello|salut|coucou|merci|bonne|bon app|voici|aujourd|ce midi|a bientot|à bientôt|n'h[ée]sitez|commande|réservation)/i;

// Transforme le message WhatsApp du menu en liste de plats, rangés par rubrique quand il y en a
export function extrairePlats(texte, boissons = BOISSONS) {
  const plats = [];
  const vus = new Set();
  let rubrique = '';

  for (const brute of String(texte || '').split(/\r?\n/)) {
    let ligne = brute
      .replace(/\p{Extended_Pictographic}|️|‍/gu, '')
      .replace(/[*_~`]/g, '')
      .replace(/^[\s\-–—•·▪►>+]+/, '')
      .trim();
    if (!ligne) continue;

    // « En dessert : » seul sur sa ligne -> nouvelle rubrique ; « Bonjour aujourd'hui nous avons : » -> Plats
    if (/^[^:]{2,40}:$/.test(ligne)) {
      const titre = ligne.slice(0, -1).trim();
      rubrique = SALUTATIONS.test(titre) || /nous avons|au menu/i.test(titre)
        ? 'Plats'
        : majuscule(titre.replace(/^(en|les|le|la|pour le|pour les|côté)\s+/i, ''));
      continue;
    }
    let ligneRubrique = rubrique;
    const avecRubrique = ligne.match(/^([^:]{2,25}?)\s*:\s*(.+)$/);
    if (avecRubrique) {
      ligneRubrique = majuscule(avecRubrique[1].trim());
      ligne = avecRubrique[2].trim();
    } else if (SALUTATIONS.test(ligne) || /^menu\b/i.test(ligne)) {
      continue;
    }
    if (ligne.length > 90) continue; // une phrase, pas un plat

    for (const morceau of ligne.split(/\s+\/\s+|\s+ou\s+|\s*;\s*|\s*\|\s*/i)) {
      const prixTrouve = morceau.match(/\s*[-–:]?\s*(\d+(?:[.,]\d{1,2})?)\s*(?:€|eur(?:os?)?)\s*$/i); // prix en fin de ligne
      const nom = majuscule(
        (prixTrouve ? morceau.slice(0, prixTrouve.index) : morceau)
          .replace(/^\d+[.)]\s*/, '') // numérotation
          .replace(/[.,;]+$/, '')
          .trim(),
      );
      if (nom.length < 2 || vus.has(cle(nom))) continue;
      vus.add(cle(nom));
      const plat = { rubrique: ligneRubrique, nom };
      if (prixTrouve) plat.prix = Number(prixTrouve[1].replace(',', '.'));
      plats.push(plat);
    }
  }
  // Le resto n'annonce pas les boissons : on propose les habituelles
  if (plats.length && !plats.some((p) => /boisson/i.test(p.rubrique))) {
    for (const nom of boissons) if (!vus.has(cle(nom))) plats.push({ rubrique: 'Boissons', nom });
  }
  return plats;
}

const BOISSONS = ['Eau plate', 'Eau gazeuse', 'Coca', 'Coca zéro'];

// Un plat commandé plusieurs fois est répété dans la liste : on le regroupe pour l'affichage
export function regrouper(plats = []) {
  const groupes = [];
  for (const nom of plats) {
    const g = groupes.find((x) => x.nom === nom);
    if (g) g.nombre += 1;
    else groupes.push({ nom, nombre: 1 });
  }
  return groupes;
}

export const platsTexte = (plats, separateur) =>
  regrouper(plats).map((g) => (g.nombre > 1 ? `${g.nombre} x ${g.nom}` : g.nom)).join(separateur);

// Regroupe les plats par rubrique pour l'affichage
export function parRubrique(plats) {
  const groupes = new Map();
  for (const p of plats) {
    if (!groupes.has(p.rubrique)) groupes.set(p.rubrique, []);
    groupes.get(p.rubrique).push(p);
  }
  return [...groupes.entries()];
}

export const prixTexte = (n) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} €`;

// Total d'après les prix du menu ; les produits sans prix connu sont comptés à part
export function totalEstime(commandes, plats) {
  const prix = new Map(plats.filter((p) => p.prix != null).map((p) => [cle(p.nom), p.prix]));
  let total = 0;
  let sansPrix = 0;
  for (const c of commandes) {
    for (const plat of c.plats || []) {
      const p = prix.get(cle(plat));
      if (p == null) sansPrix += 1;
      else total += p;
    }
  }
  return { total, sansPrix };
}

// Totaux de toutes les commandes : [{ nom, nombre }]
export function totaux(commandes) {
  const compte = new Map();
  for (const c of commandes) {
    for (const plat of c.plats || []) {
      const k = cle(plat);
      if (!k) continue;
      const actuel = compte.get(k) || { nom: plat, nombre: 0 };
      actuel.nombre += 1;
      compte.set(k, actuel);
    }
  }
  return [...compte.values()].sort((a, b) => b.nombre - a.nombre || a.nom.localeCompare(b.nom, 'fr'));
}

const LIVRAISON = 'Transcausse 22 rue Gaston castel';

// Quanta café : une puce par personne, « * Prénom : plat + dessert + boisson »
function smsParPersonne(commandes) {
  const lignes = [`Bonjour, livraison pour ${LIVRAISON}.`, '', 'Commande:', ''];
  for (const c of commandes) {
    const plats = platsTexte(c.plats, ' + ');
    const contenu = [plats, c.note && (plats ? `(${c.note})` : c.note)].filter(Boolean).join(' ');
    lignes.push(`* ${c.nom} : ${contenu || '—'}`);
  }
  lignes.push('', 'Merci à vous.');
  return lignes;
}

// Habbet pizza : les produits et leur nombre. Une commande avec remarque reste à part,
// sur sa propre ligne avec ses produits, pour que le « supplément œuf » ne s'applique qu'à elle.
function smsParProduit(commandes) {
  const lignes = ['Bonjour, commande pour Transcausse', ''];
  const sansNote = commandes.filter((c) => !c.note);
  const avecNote = commandes.filter((c) => c.note);
  for (const t of totaux(sansNote)) lignes.push(`* ${t.nombre} x ${t.nom}`);
  for (const c of avecNote) {
    const plats = platsTexte(c.plats, ' + ');
    lignes.push(`* ${plats ? `${plats} (${c.note})` : c.note}`);
  }
  lignes.push('', 'Merci à vous.');
  return lignes;
}

// Carte de Habbet pizza, chargée en un clic comme menu du jour.
// Les prix restent modifiables : c'est du texte, qu'on peut retoucher avant d'enregistrer le menu.
export const CARTE_HABBET = `Khachapur :
Khachapur Classique - 6 €
Khachapur Féta - 7 €
Khachapur Légumes - 7 €
Khachapur Original - 7,5 €
Khachapur Pesto - 7,5 €
Khachapur Gold - 8 €
Khachapur Kebab - 8 €
Khachapur Bacon - 8 €

Pizzas classiques :
Pizza Fromage - 8 €
Pizza Mozzarella - 8 €
Pizza Anchois - 8 €

Pizzas traditionnelles :
Pizza Arménienne - 9,5 €
Pizza Royale - 9,5 €
Pizza Reine - 9,5 €
Pizza Tartiflette - 9,5 €
Pizza Kebab - 9,5 €
Pizza Chèvre miel - 9,5 €
Pizza Merguez - 9,5 €
Pizza Gold - 9,5 €
Pizza Végétarienne - 9,5 €
Pizza 3 fromages - 9,5 €
Pizza 4 fromages - 11 €
Pizza 6 fromages - 11 €

Pizzas spéciales :
Pizza Barbecue chicken - 10,5 €
Pizza Savoyarde - 10,5 €
Pizza Chorizo - 10,5 €
Pizza Calzone - 11 €
Pizza Thon - 11 €
Pizza Saumon - 12 €
Pizza Fruits de mer - 12,5 €
Pizza Burger - 13 €
Pizza Crème de truffe - 13,5 €
Pizza 4 viandes - 14 €

Lahmaju :
Lahmaju Classique - 4 €
Lahmaju Original - 4,5 €`;

export const RESTOS = [
  { id: 'quanta', nom: 'Quanta café', telephone: '0649800067', format: smsParPersonne, carte: '', boissons: [...BOISSONS, 'Ice tea', 'San Pellegrino fruit'] },
  { id: 'habbet', nom: 'Habbet pizza', telephone: '0695215218', format: smsParProduit, carte: CARTE_HABBET, boissons: ['Coca', 'Coca zéro', 'Ice tea', 'Perrier', 'Eau plate'] },
];

// Le resto du jour et la personne qui passe la commande sont rangés en tête du menu enregistré
// (« #resto:habbet », « #responsable:Aurélien ») : tout le monde les voit sans changer la base de données.
const ENTETE = /^#(resto|responsable):([^\r\n]*)(?:\r?\n|$)/;

export function lireMenu(texte = '') {
  let reste = String(texte || '');
  const infos = {};
  let m;
  while ((m = reste.match(ENTETE))) {
    infos[m[1]] = m[2].trim();
    reste = reste.slice(m[0].length);
  }
  if (infos.resto) {
    return { resto: RESTOS.find((r) => r.id === infos.resto) || null, corps: reste, responsable: infos.responsable || '' };
  }
  // menus enregistrés avant le choix du resto : on le devine
  if (!texte) return { resto: null, corps: '', responsable: '' };
  return { resto: RESTOS.find((r) => r.id === (/pizza|khachapur/i.test(texte) ? 'habbet' : 'quanta')), corps: texte, responsable: '' };
}

export const ecrireMenu = (resto, corps = '', responsable = '') => {
  const qui = String(responsable || '').replace(/[\r\n]+/g, ' ').trim();
  return `#resto:${resto.id}\n${qui ? `#responsable:${qui}\n` : ''}${corps}`;
};

export const memeNom = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

export function recapitulatif(commandes, resto = RESTOS[0]) {
  if (!commandes.length) return '';
  return resto.format(commandes).join('\n');
}

// Lien SMS prérempli ; « ?&body= » est compris à la fois par iOS et Android
export function lienSms(telephone, texte) {
  const numero = String(telephone || '').replace(/[^\d+]/g, '');
  return `sms:${numero}?&body=${encodeURIComponent(texte)}`;
}
