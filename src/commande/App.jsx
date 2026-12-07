import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, ChevronLeft, ChevronRight, Lock, LogOut, Plus, X, Pencil, Trash2, Copy, Check,
  MessageSquare, RefreshCw, UtensilsCrossed, ClipboardPaste, Loader2, Pizza, Minus, Hand, Send,
} from 'lucide-react';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/inter';
import * as api from './api';
import {
  aujourdhui, decaler, jourLisible, extrairePlats, parRubrique, totaux, recapitulatif, lienSms, RESTOS, prixTexte, totalEstime, regrouper, platsTexte, memeNom, heure,
} from './outils';

const champ =
  'w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none transition-[border-color,box-shadow] placeholder:text-gray-600 focus:border-amber-400/70 focus:ring-4 focus:ring-amber-500/15';
const carte =
  'rounded-2xl border border-white/[0.07] bg-[#111] p-5 shadow-[0_24px_48px_-32px_rgba(0,0,0,0.9)] sm:p-6';
const titre = 'm-0 text-lg font-semibold tracking-tight [font-family:var(--font-display)]';
const bouton =
  'inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-xl border-0 px-3.5 py-2 text-sm font-medium transition-[background-color,color,transform,box-shadow] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100';
const principal = `${bouton} bg-amber-500 font-semibold text-black shadow-[0_10px_28px_-12px_rgba(245,158,11,0.7)] hover:bg-amber-400`;
const secondaire = `${bouton} bg-white/[0.06] text-gray-200 hover:bg-white/[0.11] hover:text-white`;
const puce =
  'inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-[background-color,border-color,color,transform] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400';

const CLE_MDP = 'commande-du-jour:mdp';
const CLE_NOM = 'commande-du-jour:nom';
const MAX_PLATS = 15; // limite fixée côté base
const boutonQuantite =
  'inline-flex cursor-pointer items-center rounded-full border-0 bg-black/30 p-1 text-amber-200/80 hover:bg-black/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40';

const lireLocal = (cle) => {
  try {
    return localStorage.getItem(cle) || '';
  } catch {
    return '';
  }
};
const ecrireLocal = (cle, valeur) => {
  try {
    if (valeur) localStorage.setItem(cle, valeur);
    else localStorage.removeItem(cle);
  } catch {
    // stockage indisponible : tant pis, on redemandera
  }
};

function Page({ children, onQuitter }) {
  return (
    <div className="commande-du-jour relative isolate min-h-screen overflow-hidden bg-[#0a0a0a] px-4 pb-24 pt-6 text-white antialiased [font-family:var(--font-body)] selection:bg-amber-500 selection:text-black sm:px-8 sm:pt-8">
      <div className="pointer-events-none absolute -top-56 left-1/2 -z-10 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(245,158,11,0.13),transparent)]" aria-hidden="true" />
      <div className="mx-auto max-w-5xl space-y-5">
        <header className="flex items-center justify-between gap-4 pb-2">
          <div className="flex items-center gap-3.5">
            <Link to="/" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-gray-400 transition-colors hover:bg-white/[0.11] hover:text-white" aria-label="Retour au portfolio">
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="m-0 flex items-center gap-2.5 text-2xl font-bold tracking-tight [font-family:var(--font-display)] sm:text-[2rem]">
                <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-500/15 sm:grid text-amber-400"><UtensilsCrossed size={20} /></span>
                Commande du jour
              </h1>
              <p className="m-0 mt-1 text-sm text-gray-500">Une équipe par resto, chacun note son repas, un seul SMS par resto</p>
            </div>
          </div>
          {onQuitter && (
            <button type="button" onClick={onQuitter} className={secondaire} title="Se déconnecter">
              <LogOut size={16} />
            </button>
          )}
        </header>
        {children}
      </div>
    </div>
  );
}

function NonConfigure() {
  return (
    <Page>
      <div className={`${carte} space-y-2 text-sm text-gray-300`}>
        <p className="m-0 font-semibold text-white">Base de données non branchée</p>
        <p className="m-0">
          Renseigne <code>VITE_SUPABASE_URL</code> et <code>VITE_SUPABASE_ANON_KEY</code> (fichier <code>.env</code> en local, secrets GitHub en ligne),
          puis exécute <code>supabase/commande-du-jour.sql</code> dans Supabase.
        </p>
      </div>
    </Page>
  );
}

function Connexion({ onConnecte }) {
  const [mdp, setMdp] = useState('');
  const [erreur, setErreur] = useState('');
  const [attente, setAttente] = useState(false);

  const valider = async (e) => {
    e.preventDefault();
    setAttente(true);
    setErreur('');
    try {
      await api.verifier(mdp);
      ecrireLocal(CLE_MDP, mdp);
      onConnecte(mdp);
    } catch (err) {
      setErreur(err.message);
    } finally {
      setAttente(false);
    }
  };

  return (
    <Page>
      <form onSubmit={valider} className={`${carte} mx-auto max-w-sm space-y-3`}>
        <p className={`${titre} flex items-center gap-2`}><Lock size={16} className="text-amber-400" /> Accès réservé à l'équipe</p>
        <input
          type="password" className={champ} placeholder="Mot de passe" autoFocus autoComplete="current-password"
          value={mdp} onChange={(e) => setMdp(e.target.value)}
        />
        {erreur && <p className="m-0 text-sm text-red-400">{erreur}</p>}
        <button type="submit" className={`${principal} w-full`} disabled={!mdp || attente}>
          {attente ? <Loader2 size={16} className="animate-spin" /> : 'Entrer'}
        </button>
      </form>
    </Page>
  );
}

function Menu({ resto, texte, plats, choisis, onChoisir, onEnregistrer }) {
  const [edition, setEdition] = useState(!texte);
  const [brouillon, setBrouillon] = useState(texte);
  const [attente, setAttente] = useState(false);

  useEffect(() => {
    setBrouillon(texte);
    setEdition(!texte);
  }, [texte]);

  const enregistrer = async () => {
    setAttente(true);
    const ok = await onEnregistrer(brouillon);
    setAttente(false);
    if (ok) setEdition(false);
  };

  const coller = async () => {
    try {
      setBrouillon(await navigator.clipboard.readText());
    } catch {
      // presse-papiers refusé : l'utilisateur colle à la main
    }
  };

  return (
    <section className={`${carte} space-y-3`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className={titre}>Menu du jour</h2>
        {!edition && (
          <button type="button" className={secondaire} onClick={() => setEdition(true)}><Pencil size={14} /> Modifier</button>
        )}
      </div>

      {edition ? (
        <div className="space-y-2">
          <p className="m-0 text-sm text-gray-400">
            {resto.carte
              ? 'Carte du resto : tu peux corriger un prix ou retirer un produit, puis enregistrer.'
              : `Colle ici le message WhatsApp de ${resto.nom}, puis enregistre : les plats seront proposés à chacun.`}
          </p>
          <textarea
            className={`${champ} min-h-[160px] font-mono text-xs`} value={brouillon}
            onChange={(e) => setBrouillon(e.target.value)} placeholder={'Entrée : salade de chèvre chaud\nPlat : poulet basquaise / lasagnes\nDessert : tarte aux pommes'}
          />
          {brouillon.trim() && (
            <p className="m-0 text-xs text-gray-500">{extrairePlats(brouillon, []).length} plat(s) reconnu(s)</p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={principal} onClick={enregistrer} disabled={attente}>
              {attente ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Enregistrer le menu
            </button>
            {resto.carte && (
              <button type="button" className={secondaire} onClick={() => setBrouillon(resto.carte)}>
                <RefreshCw size={16} /> Recharger la carte
              </button>
            )}
            {!resto.carte && navigator.clipboard?.readText && (
              <button type="button" className={secondaire} onClick={coller}><ClipboardPaste size={16} /> Coller</button>
            )}
            {texte && (
              <button type="button" className={secondaire} onClick={() => { setBrouillon(texte); setEdition(false); }}>Annuler</button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {plats.length === 0 && <p className="m-0 text-sm text-gray-400">Aucun plat reconnu : écris ta commande en texte libre ci-dessous.</p>}
          {parRubrique(plats).map(([rubrique, liste]) => (
            <div key={rubrique || '-'} className="space-y-2">
              {rubrique && <p className="m-0 text-xs font-semibold uppercase tracking-[0.08em] text-gray-500">{rubrique}</p>}
              <div className="flex flex-wrap gap-2">
                {liste.map(({ nom, prix }) => {
                  const actif = choisis.includes(nom);
                  return (
                    <button
                      key={nom} type="button" onClick={() => onChoisir(nom)}
                      aria-pressed={actif}
                      className={`${puce} ${actif ? 'border-amber-400 bg-amber-500/20 text-amber-100' : 'border-white/10 bg-white/[0.04] text-gray-200 hover:border-amber-500/50 hover:bg-amber-500/[0.06] hover:text-white'}`}
                    >
                      {actif ? <Check size={14} className="text-amber-300" /> : <Plus size={14} className="text-gray-500" />} {nom}
                      {prix != null && <span className={`text-xs tabular-nums ${actif ? 'text-amber-200/70' : 'text-gray-500'}`}>{prixTexte(prix)}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <details>
            <summary className="cursor-pointer text-xs text-gray-500 hover:text-gray-300">Voir le message d'origine</summary>
            <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-black/40 p-3 text-xs text-gray-400">{texte}</pre>
          </details>
        </div>
      )}
    </section>
  );
}

function MaCommande({ nom, setNom, choisis, setChoisis, note, setNote, existante, autres, resto, envoi, onEnregistrer }) {
  const [autre, setAutre] = useState('');
  const [attente, setAttente] = useState(false);

  const ajouterUn = (plat) => choisis.length < MAX_PLATS && setChoisis([...choisis, plat]);
  const retirerUn = (plat) => {
    const i = choisis.lastIndexOf(plat);
    setChoisis(choisis.filter((_, j) => j !== i));
  };

  const ajouterAutre = () => {
    const plat = autre.trim();
    if (plat && choisis.length < MAX_PLATS) setChoisis([...choisis, plat]);
    setAutre('');
  };

  const envoyer = async (e) => {
    e.preventDefault();
    setAttente(true);
    await onEnregistrer();
    setAttente(false);
  };

  return (
    <form onSubmit={envoyer} className={`${carte} space-y-3`}>
      <h2 className={titre}>Ma commande chez {resto.nom}</h2>
      {autres.length > 0 && (
        <p className="m-0 rounded-xl bg-white/[0.04] px-3 py-2 text-xs text-gray-400">
          Tu as aussi commandé chez {autres.map((c) => RESTOS.find((r) => r.id === c.resto)?.nom || c.resto).join(' et ')} :{' '}
          {autres.map((c) => platsTexte(c.plats, ', ')).join(' / ')}
        </p>
      )}
      <label className="block space-y-1">
        <span className="text-xs font-medium text-gray-400">Prénom</span>
        <input className={champ} value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ton prénom" maxLength={40} />
      </label>

      <div className="space-y-1">
        <span className="text-xs font-medium text-gray-400">Plats choisis</span>
        <div className="flex min-h-[38px] flex-wrap gap-2">
          {choisis.length === 0 && <span className="self-center text-sm text-gray-600">Touche un plat du menu ou ajoute-le ci-dessous</span>}
          {regrouper(choisis).map(({ nom: plat, nombre }) => (
            <span key={plat} className={`${puce} cursor-default gap-1.5 border-amber-400/50 bg-amber-500/15 text-amber-100`}>
              <button type="button" className={boutonQuantite} onClick={() => retirerUn(plat)} aria-label={nombre > 1 ? `Un ${plat} de moins` : `Retirer ${plat}`}>
                {nombre > 1 ? <Minus size={12} /> : <X size={12} />}
              </button>
              {nombre > 1 && <strong className="tabular-nums">{nombre} ×</strong>} {plat}
              <button type="button" className={boutonQuantite} onClick={() => ajouterUn(plat)} disabled={choisis.length >= MAX_PLATS} aria-label={`Un ${plat} de plus`}>
                <Plus size={12} />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            className={champ} value={autre} onChange={(e) => setAutre(e.target.value)} placeholder="Autre chose (texte libre)"
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); ajouterAutre(); } }} maxLength={80}
          />
          <button type="button" className={secondaire} onClick={ajouterAutre} disabled={!autre.trim()}><Plus size={16} /></button>
        </div>
      </div>

      <label className="block space-y-1">
        <span className="text-xs font-medium text-gray-400">Remarque (optionnel)</span>
        <input className={champ} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Sans oignons, sauce à part…" maxLength={300} />
      </label>

      {envoi && (
        <p className="m-0 rounded-xl bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
          La commande {resto.nom} est partie à <strong>{heure(envoi.le)}</strong> : ce que tu changes maintenant n'y sera pas{envoi.par ? <>, préviens <strong>{envoi.par}</strong></> : ''}.
        </p>
      )}
      <button type="submit" className={`${principal} w-full`} disabled={attente || !nom.trim() || (choisis.length === 0 && !note.trim())}>
        {attente ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
        {existante ? 'Mettre à jour ma commande' : 'Valider ma commande'}
      </button>
    </form>
  );
}

function Commandes({ commandes, envoyeLe, onModifier, onSupprimer }) {
  return (
    <section className={`${carte} space-y-3`}>
      <h2 className={`${titre} flex items-center gap-2`}>Commandes <span className="rounded-full bg-white/[0.07] px-2 py-0.5 text-xs font-semibold tabular-nums text-gray-300">{commandes.length}</span></h2>
      {commandes.length === 0 ? (
        <p className="m-0 text-sm text-gray-500">Personne n'a encore commandé.</p>
      ) : (
        <ul className="m-0 list-none space-y-2 p-0">
          {commandes.map((c) => (
            <li key={c.id} className="flex items-start gap-3 rounded-xl border border-white/[0.05] bg-black/30 px-3 py-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-500/15 text-sm font-semibold uppercase text-amber-300" aria-hidden="true">
                {c.nom.trim().charAt(0)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="m-0 flex flex-wrap items-center gap-2 font-medium">
                  {c.nom}
                  {envoyeLe && c.maj_le && new Date(c.maj_le) > new Date(envoyeLe) && (
                    <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[11px] font-semibold text-red-300">après l'envoi</span>
                  )}
                </p>
                <p className="m-0 text-sm text-gray-300">{platsTexte(c.plats, ', ') || '—'}</p>
                {c.note && <p className="m-0 text-xs italic text-gray-500">{c.note}</p>}
              </div>
              <div className="flex shrink-0 gap-1">
                <button type="button" className={`${secondaire} px-2`} onClick={() => onModifier(c)} aria-label={`Modifier la commande de ${c.nom}`}><Pencil size={14} /></button>
                <button type="button" className={`${secondaire} px-2 hover:text-red-400`} onClick={() => onSupprimer(c)} aria-label={`Supprimer la commande de ${c.nom}`}><Trash2 size={14} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Envoi({ commandes, resto, plats, responsable, moi, envoyeLe, envoyePar, onPrendre, onEnvoye }) {
  const [modifie, setModifie] = useState(null);
  const [copie, setCopie] = useState(false);
  const [prise, setPrise] = useState(false);
  // Le lien a ouvert Messages : on ne sait pas si le SMS est parti, on le demande au retour
  const [aConfirmer, setAConfirmer] = useState(false);
  const [confirmation, setConfirmation] = useState(false);

  useEffect(() => {
    setModifie(null);
    setAConfirmer(false);
  }, [resto.id]);

  const confirmer = async () => {
    setConfirmation(true);
    const ok = await onEnvoye(true);
    setConfirmation(false);
    if (ok) setAConfirmer(false);
  };

  const genere = useMemo(() => recapitulatif(commandes, resto), [commandes, resto]);
  const texte = modifie ?? genere;
  const liste = totaux(commandes);
  const { total, sansPrix } = totalEstime(commandes, plats);

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(texte);
      setCopie(true);
      setTimeout(() => setCopie(false), 1500);
    } catch {
      // presse-papiers indisponible
    }
  };

  return (
    <section className={`${carte} space-y-3`}>
      <h2 className={titre}>Récap & envoi</h2>
      {commandes.length === 0 ? (
        <p className="m-0 text-sm text-gray-500">Le récapitulatif apparaîtra dès la première commande.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {liste.map((t) => (
              <span key={t.nom} className="rounded-full bg-amber-500/15 px-3 py-1 text-sm text-amber-100">
                <strong className="tabular-nums">{t.nombre}</strong> × {t.nom}
              </span>
            ))}
          </div>
          {total > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-white/[0.06] bg-black/30 px-4 py-3">
              <span className="text-sm text-gray-400">Total estimé</span>
              <span className="text-right">
                <strong className="text-2xl font-bold tabular-nums tracking-tight text-white [font-family:var(--font-display)]">{prixTexte(total)}</strong>
                {sansPrix > 0 && <span className="block text-xs text-gray-500">+ {sansPrix} produit(s) sans prix</span>}
              </span>
            </div>
          )}
          {envoyeLe && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
              <span><Send size={14} className="mr-1 inline align-[-2px]" /> Commande passée à <strong>{heure(envoyeLe)}</strong>{envoyePar && <> par <strong>{envoyePar}</strong></>}.</span>
              {moi && (
                <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-xs text-emerald-300/70 underline underline-offset-2 hover:text-emerald-200" onClick={() => onEnvoye(false)}>
                  Pas partie finalement
                </button>
              )}
            </div>
          )}
          {!envoyeLe && responsable && !moi && (
            <p className="m-0 rounded-xl bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
              <Hand size={14} className="mr-1 inline align-[-2px]" /> C'est <strong>{responsable}</strong> qui envoie la commande aujourd'hui.
            </p>
          )}
          {!responsable && (
            <p className="m-0 text-xs text-gray-500">Pour envoyer, prends d'abord la main : l'équipe saura que tu t'en occupes.</p>
          )}
          <textarea className={`${champ} min-h-[200px] font-mono text-xs`} value={texte} onChange={(e) => setModifie(e.target.value)} />
          {modifie !== null && (
            <button type="button" className={secondaire} onClick={() => setModifie(null)}><RefreshCw size={14} /> Régénérer depuis les commandes</button>
          )}
          <div className="flex flex-wrap gap-2">
            {!moi && (
              <button
                type="button" className={responsable ? secondaire : principal} disabled={prise}
                onClick={async () => {
                  if (responsable && !window.confirm(`${responsable} s'occupe déjà de la commande. Prendre la main à sa place ?`)) return;
                  setPrise(true);
                  await onPrendre(Boolean(responsable));
                  setPrise(false);
                }}
              >
                {prise ? <Loader2 size={16} className="animate-spin" /> : <Hand size={16} />}
                {responsable ? 'Prendre la main' : "Je m'occupe de la commande"}
              </button>
            )}
            {moi ? (
              <a href={lienSms(resto.telephone, texte)} onClick={() => setAConfirmer(true)} className={`${principal} flex-1 no-underline hover:text-black sm:flex-none`}>
                <MessageSquare size={16} /> {envoyeLe ? 'Rouvrir le SMS' : 'Ouvrir le SMS'} pour {resto.nom}
              </a>
            ) : (
              <button type="button" className={`${principal} flex-1 sm:flex-none`} disabled title="Prends la main pour envoyer">
                <MessageSquare size={16} /> Ouvrir le SMS pour {resto.nom}
              </button>
            )}
            <button type="button" className={secondaire} onClick={copier}>
              {copie ? <Check size={16} /> : <Copy size={16} />} {copie ? 'Copié' : 'Copier le texte'}
            </button>
          </div>
          {moi && !aConfirmer && (
            <p className="m-0 text-xs text-gray-500">Le bouton ouvre l'appli Messages du téléphone avec le texte prêt : c'est là que tu appuies sur Envoyer. Sur ordinateur, utilise plutôt « Copier le texte ».</p>
          )}
          {moi && aConfirmer && (
            <div className="space-y-2.5 rounded-xl border border-emerald-400/40 bg-emerald-500/[0.08] px-4 py-3" role="alertdialog" aria-labelledby="sms-parti">
              <p id="sms-parti" className="m-0 text-sm font-semibold text-emerald-100">Le SMS à {resto.nom} est bien parti ?</p>
              <p className="m-0 text-xs text-gray-400">L'équipe ne sera prévenue qu'une fois que tu auras confirmé.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={`${bouton} bg-emerald-500 font-semibold text-black hover:bg-emerald-400`} disabled={confirmation} onClick={confirmer}>
                  {confirmation ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Oui, prévenir l'équipe
                </button>
                <button type="button" className={secondaire} disabled={confirmation} onClick={() => setAConfirmer(false)}>Pas encore</button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

// Un onglet par resto : chacun montre son équipe et qui s'occupe de la commande
function Onglets({ actif, onChoisir, infos }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2" role="tablist" aria-label="Restos">
      {RESTOS.map((r) => {
        const { equipe, responsable, jeCommande, envoyeLe } = infos(r.id);
        const selection = r.id === actif;
        const orphelin = equipe.length > 0 && !responsable && !envoyeLe; // des commandes, mais personne pour envoyer
        return (
          <button
            key={r.id} type="button" role="tab" aria-selected={selection} onClick={() => onChoisir(r.id)}
            className={`${bouton} relative justify-start gap-3 rounded-2xl border border-solid px-4 py-3 text-left ${selection
              ? 'bg-amber-500/[0.12] text-white'
              : 'bg-[#111] text-gray-300 hover:text-white'} ${orphelin
              ? 'border-red-400/70 shadow-[0_0_0_3px_rgba(248,113,113,0.15)]'
              : envoyeLe ? 'border-emerald-400/50' : selection ? 'border-amber-400/70' : 'border-white/[0.07] hover:border-amber-500/40'}`}
          >
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${selection ? 'bg-amber-500 text-black' : 'bg-white/[0.06] text-amber-400'}`}>
              {r.carte ? <Pizza size={20} /> : <UtensilsCrossed size={20} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 font-semibold [font-family:var(--font-display)]">
                {r.nom}
                {jeCommande && <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-medium text-amber-300 [font-family:var(--font-body)]">ma commande</span>}
              </span>
              <span className="block truncate text-xs text-gray-500">
                {equipe.length ? `${equipe.length} pers. : ${equipe.join(', ')}` : 'Personne pour l’instant'}
                {responsable && ` · envoi : ${responsable}`}
              </span>
              {envoyeLe && (
                <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                  <Send size={11} /> Commande passée à {heure(envoyeLe)}
                </span>
              )}
              {orphelin && (
                <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-2 py-0.5 text-[11px] font-semibold text-red-300">
                  <span className="relative flex h-2 w-2" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-red-400" />
                  </span>
                  Personne pour envoyer la commande
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// Une seule personne passe la commande : on l'annonce pour éviter les doublons
function Responsable({ resto, responsable, moi, envoyeLe, envoyePar, onPrendre, onLacher }) {
  const [attente, setAttente] = useState(false);
  const agir = async (action) => {
    setAttente(true);
    await action();
    setAttente(false);
  };
  if (envoyeLe) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.08] px-4 py-3 text-sm text-emerald-100" role="status">
        <Send size={16} className="shrink-0 text-emerald-400" />
        <span>Commande {resto.nom} passée à <strong>{heure(envoyeLe)}</strong>{envoyePar && <> par <strong>{envoyePar}</strong></>}.</span>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.07] bg-[#111] px-4 py-3">
      <p className="m-0 flex items-center gap-2 text-sm">
        <Hand size={16} className={responsable ? 'text-amber-400' : 'text-gray-500'} />
        {!responsable && <span className="text-gray-400">Personne ne s'occupe encore de la commande {resto.nom}.</span>}
        {responsable && moi && <span className="text-amber-100">Tu t'occupes de la commande {resto.nom}.</span>}
        {responsable && !moi && <span className="text-gray-300"><strong className="text-amber-100">{responsable}</strong> s'occupe de la commande {resto.nom}.</span>}
      </p>
      {!responsable && (
        <button type="button" className={principal} disabled={attente} onClick={() => agir(() => onPrendre(false))}>
          {attente ? <Loader2 size={16} className="animate-spin" /> : <Hand size={16} />} Je m'occupe de la commande
        </button>
      )}
      {responsable && moi && (
        <button type="button" className={secondaire} disabled={attente} onClick={() => agir(onLacher)}>Je laisse la main</button>
      )}
      {responsable && !moi && (
        <button
          type="button" className="cursor-pointer rounded-lg border-0 bg-transparent px-2 py-1 text-xs text-gray-500 underline underline-offset-2 hover:text-gray-300"
          disabled={attente}
          onClick={() => window.confirm(`${responsable} s'occupe déjà de la commande. Prendre la main à sa place ?`) && agir(() => onPrendre(true))}
        >
          Prendre la main
        </button>
      )}
    </div>
  );
}

// Déjà une commande ailleurs : on la garde (un plat ici, un dessert là-bas) ou on la vide
function AutreCommande({ autres, resto, onGarder, onVider, onAnnuler }) {
  const [attente, setAttente] = useState(null);
  const agir = async (quoi, action) => {
    setAttente(quoi);
    await action();
    setAttente(null);
  };
  const ailleurs = autres.map((c) => RESTOS.find((r) => r.id === c.resto)?.nom || c.resto).join(' et ');
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="autre-commande-titre">
      <div className={`${carte} w-full max-w-md space-y-4`}>
        <h2 id="autre-commande-titre" className={titre}>Tu as déjà une commande chez {ailleurs}</h2>
        <ul className="m-0 list-none space-y-1.5 p-0">
          {autres.map((c) => (
            <li key={c.id} className="rounded-xl bg-black/30 px-3 py-2 text-sm text-gray-300">
              <span className="font-medium text-white">{RESTOS.find((r) => r.id === c.resto)?.nom || c.resto} :</span> {platsTexte(c.plats, ', ') || '—'}
              {c.note && <span className="text-gray-500"> ({c.note})</span>}
            </li>
          ))}
        </ul>
        <p className="m-0 text-sm text-gray-400">Tu veux commander aussi chez {resto.nom} ?</p>
        <div className="grid gap-2">
          <button type="button" className={principal} disabled={attente !== null} onClick={() => agir('garder', onGarder)}>
            {attente === 'garder' ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Garder les deux commandes
          </button>
          <button type="button" className={`${secondaire} hover:text-red-300`} disabled={attente !== null} onClick={() => agir('vider', onVider)}>
            {attente === 'vider' ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} Vider celle chez {ailleurs}
          </button>
          <button type="button" className="cursor-pointer border-0 bg-transparent p-2 text-sm text-gray-500 hover:text-gray-300" disabled={attente !== null} onClick={onAnnuler}>
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
}

const CLE_ONGLET = 'commande-du-jour:onglet';

function Journee({ mdp, onDeconnecte }) {
  const [jour, setJour] = useState(aujourdhui);
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState('');
  const [nom, setNom] = useState(() => lireLocal(CLE_NOM));
  const [onglet, setOnglet] = useState(() => lireLocal(CLE_ONGLET));
  const [choisis, setChoisis] = useState([]);
  const [note, setNote] = useState('');
  const [conflit, setConflit] = useState(null);

  const charger = useCallback(async () => {
    try {
      const d = await api.journee(mdp, jour);
      setDonnees({ ...d, jour });
      setErreur('');
    } catch (err) {
      if (err instanceof api.ErreurMdp) onDeconnecte();
      else setErreur(err.message);
    }
  }, [mdp, jour, onDeconnecte]);

  // Rafraîchit régulièrement pour voir les commandes des collègues
  useEffect(() => {
    charger();
    const relire = () => document.visibilityState === 'visible' && charger();
    const minuteur = setInterval(relire, 20000);
    document.addEventListener('visibilitychange', relire);
    return () => {
      clearInterval(minuteur);
      document.removeEventListener('visibilitychange', relire);
    };
  }, [charger]);

  const pret = donnees?.jour === jour;
  const commandes = pret ? donnees.commandes : [];
  const mesCommandes = commandes.filter((c) => memeNom(c.nom, nom));

  // Onglet ouvert : le dernier choisi, sinon le resto où j'ai commandé, sinon le plus fréquenté
  const parDefaut = () => {
    const mien = mesCommandes[0]?.resto;
    if (mien) return mien;
    const compte = (id) => commandes.filter((c) => c.resto === id).length;
    return [...RESTOS].sort((a, b) => compte(b.id) - compte(a.id))[0].id;
  };
  const resto = RESTOS.find((r) => r.id === onglet) || (pret ? RESTOS.find((r) => r.id === parDefaut()) : null) || RESTOS[0];

  const ligne = (id) => (pret ? donnees.restos.find((m) => m.resto === id) : null) || { menu: '', responsable: '', envoye_le: null, envoye_par: '' };
  const infos = (id) => ({
    equipe: commandes.filter((c) => c.resto === id).map((c) => c.nom),
    responsable: ligne(id).responsable,
    jeCommande: mesCommandes.some((c) => c.resto === id),
    envoyeLe: ligne(id).envoye_le,
  });

  const { responsable, envoye_le: envoyeLe, envoye_par: envoyePar } = ligne(resto.id);
  const corps = ligne(resto.id).menu || resto.carte; // Habbet : la carte fixe tant que personne ne l'a retouchée
  const moi = Boolean(responsable) && memeNom(responsable, nom);
  const plats = useMemo(() => extrairePlats(corps, resto.boissons), [corps, resto]);
  const commandesResto = commandes.filter((c) => c.resto === resto.id);
  const existante = commandesResto.find((c) => memeNom(c.nom, nom));
  const autres = mesCommandes.filter((c) => c.resto !== resto.id);

  // Reprend ma commande de ce resto ; repart de zéro en changeant de resto, de jour, ou en quittant un prénom connu
  const precedent = useRef({ cle: '', id: null });
  useEffect(() => {
    const cle = `${jour}|${resto.id}`;
    if (existante) {
      setChoisis(existante.plats);
      setNote(existante.note);
    } else if (precedent.current.id || precedent.current.cle !== cle) {
      setChoisis([]);
      setNote('');
    }
    precedent.current = { cle, id: existante?.id ?? null };
  }, [existante?.id, jour, resto.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const executer = async (action) => {
    try {
      await action();
      await charger();
      return true;
    } catch (err) {
      if (err instanceof api.ErreurMdp) onDeconnecte();
      else setErreur(err.message);
      return false;
    }
  };

  const choisirOnglet = (id) => {
    setOnglet(id);
    ecrireLocal(CLE_ONGLET, id);
  };

  const demanderNom = () => {
    let qui = nom.trim();
    if (!qui) {
      qui = (window.prompt('Ton prénom ?') || '').trim();
      if (qui) {
        setNom(qui);
        ecrireLocal(CLE_NOM, qui);
      }
    }
    return qui;
  };

  const prendre = (forcer = false) => {
    const qui = demanderNom();
    if (!qui) return Promise.resolve(false);
    return executer(async () => {
      const actuel = await api.responsable(mdp, jour, resto.id, qui, forcer);
      if (!memeNom(actuel, qui)) setErreur(`${actuel} s'occupe déjà de la commande ${resto.nom}.`);
    });
  };

  const lacher = () => executer(() => api.responsable(mdp, jour, resto.id, '', true));

  // Le lien SMS s'ouvre : on prévient tout le monde que la commande est partie
  const marquerEnvoye = (envoye) => executer(() => api.envoye(mdp, jour, resto.id, nom.trim(), envoye));

  const basculer = (plat) => setChoisis((liste) => (liste.includes(plat) ? liste.filter((p) => p !== plat) : [...liste, plat]));

  const passerCommande = () => api.commander(mdp, jour, resto.id, nom.trim(), choisis, note.trim());

  const enregistrer = () => {
    ecrireLocal(CLE_NOM, nom.trim());
    // nouvelle commande ici alors que j'en ai une ailleurs : je choisis de la garder ou de la vider
    if (!existante && autres.length) {
      setConflit(autres);
      return Promise.resolve(false);
    }
    return executer(passerCommande);
  };

  const garderLesDeux = async () => {
    await executer(passerCommande);
    setConflit(null);
  };

  const viderLesAutres = async () => {
    await executer(async () => {
      await passerCommande();
      for (const c of conflit) await api.supprimer(mdp, c.id);
    });
    setConflit(null);
  };

  const supprimer = (c) => {
    if (!window.confirm(`Supprimer la commande de ${c.nom} chez ${resto.nom} ?`)) return;
    executer(() => api.supprimer(mdp, c.id)).then((ok) => {
      if (ok && memeNom(c.nom, nom)) {
        setChoisis([]);
        setNote('');
      }
    });
  };

  const modifier = (c) => {
    setNom(c.nom);
    setChoisis(c.plats);
    setNote(c.note);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const changerJour = (n) => {
    setJour((j) => decaler(j, n));
    setChoisis([]);
    setNote('');
  };

  return (
    <Page onQuitter={onDeconnecte}>
      <div className="mx-auto flex max-w-md items-center justify-between gap-1 rounded-2xl border border-white/[0.07] bg-[#111] p-1.5">
        <button type="button" className={`${secondaire} px-2.5`} onClick={() => changerJour(-1)} aria-label="Jour précédent"><ChevronLeft size={18} /></button>
        <p className="m-0 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center font-semibold [font-family:var(--font-display)]">
          {jourLisible(jour)}
          {jour === aujourdhui() && <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-medium text-amber-300 [font-family:var(--font-body)]">aujourd'hui</span>}
        </p>
        <button type="button" className={`${secondaire} px-2.5`} onClick={() => changerJour(1)} aria-label="Jour suivant"><ChevronRight size={18} /></button>
      </div>

      {erreur && <p className="m-0 rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300">{erreur}</p>}

      {!pret ? (
        <div className="flex justify-center py-16 text-gray-500"><Loader2 className="animate-spin" /></div>
      ) : (
        <>
        <Onglets actif={resto.id} onChoisir={choisirOnglet} infos={infos} />
        <Responsable resto={resto} responsable={responsable} moi={moi} envoyeLe={envoyeLe} envoyePar={envoyePar} onPrendre={prendre} onLacher={lacher} />
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-5">
            <Menu
              key={`${jour}|${resto.id}`}
              resto={resto} texte={corps} plats={plats} choisis={choisis} onChoisir={basculer}
              onEnregistrer={(texte) => executer(() => api.enregistrerMenu(mdp, jour, resto.id, texte))}
            />
            <MaCommande
              nom={nom} setNom={setNom} choisis={choisis} setChoisis={setChoisis} note={note} setNote={setNote}
              existante={existante} autres={autres} resto={resto} onEnregistrer={enregistrer}
              envoi={envoyeLe ? { le: envoyeLe, par: memeNom(envoyePar, nom) ? '' : envoyePar } : null}
            />
          </div>
          <div className="space-y-5">
            <Commandes commandes={commandesResto} envoyeLe={envoyeLe} onModifier={modifier} onSupprimer={supprimer} />
            <Envoi
              commandes={commandesResto} resto={resto} plats={plats} responsable={responsable} moi={moi}
              envoyeLe={envoyeLe} envoyePar={envoyePar} onPrendre={prendre} onEnvoye={marquerEnvoye}
            />
          </div>
        </div>
        </>
      )}
      {conflit && (
        <AutreCommande
          autres={conflit} resto={resto} onGarder={garderLesDeux} onVider={viderLesAutres} onAnnuler={() => setConflit(null)}
        />
      )}
    </Page>
  );
}

export default function CommandeApp() {
  const [mdp, setMdp] = useState(() => lireLocal(CLE_MDP));
  const deconnecter = useCallback(() => {
    ecrireLocal(CLE_MDP, '');
    setMdp('');
  }, []);

  if (!api.configure) return <NonConfigure />;
  if (!mdp) return <Connexion onConnecte={setMdp} />;
  return <Journee mdp={mdp} onDeconnecte={deconnecter} />;
}
