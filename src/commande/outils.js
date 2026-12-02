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
export function extrairePlats(texte) {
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

    // « Plats : » seul sur sa ligne -> nouvelle rubrique
    if (/^[^:]{2,30}:$/.test(ligne)) {
      rubrique = majuscule(ligne.slice(0, -1).trim());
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
      const nom = majuscule(
        morceau
          .replace(/\s*[-–:]?\s*\d+(?:[.,]\d{1,2})?\s*(?:€|eur(?:os?)?)\s*$/i, '') // prix en fin de ligne
          .replace(/^\d+[.)]\s*/, '') // numérotation
          .replace(/[.,;]+$/, '')
          .trim(),
      );
      if (nom.length < 2 || vus.has(cle(nom))) continue;
      vus.add(cle(nom));
      plats.push({ rubrique: ligneRubrique, nom });
    }
  }
  return plats;
}

// Regroupe les plats par rubrique pour l'affichage
export function parRubrique(plats) {
  const groupes = new Map();
  for (const p of plats) {
    if (!groupes.has(p.rubrique)) groupes.set(p.rubrique, []);
    groupes.get(p.rubrique).push(p.nom);
  }
  return [...groupes.entries()];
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

export function recapitulatif(commandes, { detail = true } = {}) {
  if (!commandes.length) return '';
  const lignes = ['Bonjour, voici notre commande pour ce midi :', ''];
  for (const t of totaux(commandes)) lignes.push(`- ${t.nombre} x ${t.nom}`);
  if (detail) {
    lignes.push('', 'Détail :');
    for (const c of commandes) {
      const plats = (c.plats || []).join(', ') || '—';
      lignes.push(`${c.nom} : ${plats}${c.note ? ` (${c.note})` : ''}`);
    }
  } else {
    const notes = commandes.filter((c) => c.note);
    if (notes.length) {
      lignes.push('', 'Remarques :');
      for (const c of notes) lignes.push(`${c.nom} : ${c.note}`);
    }
  }
  lignes.push('', 'Merci !');
  return lignes.join('\n');
}

// Lien SMS prérempli ; « ?&body= » est compris à la fois par iOS et Android
export function lienSms(telephone, texte) {
  const numero = String(telephone || '').replace(/[^\d+]/g, '');
  return `sms:${numero}?&body=${encodeURIComponent(texte)}`;
}
