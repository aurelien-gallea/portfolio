import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, ChevronLeft, ChevronRight, Lock, LogOut, Plus, X, Pencil, Trash2, Copy, Check,
  MessageSquare, RefreshCw, UtensilsCrossed, ClipboardPaste, Loader2, Pizza,
} from 'lucide-react';
import * as api from './api';
import {
  aujourdhui, decaler, jourLisible, extrairePlats, parRubrique, totaux, recapitulatif, lienSms, RESTOS, prixTexte, totalEstime, lireMenu, ecrireMenu,
} from './outils';

const champ =
  'w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none transition-colors placeholder:text-gray-600 focus:border-amber-500/60';
const carte = 'rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 sm:p-5';
const bouton =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border-0 px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50';
const principal = `${bouton} bg-amber-500 text-black hover:bg-amber-400`;
const secondaire = `${bouton} bg-white/5 text-gray-200 hover:bg-white/10`;
const puce =
  'inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-sm transition-colors';

const CLE_MDP = 'commande-du-jour:mdp';
const CLE_NOM = 'commande-du-jour:nom';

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
    <div className="min-h-screen bg-[#0a0a0a] px-4 pb-24 pt-6 text-white sm:px-8">
      <div className="mx-auto max-w-5xl space-y-4">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to="/" className="rounded-xl bg-white/5 p-2 text-gray-400 hover:bg-white/10 hover:text-white" aria-label="Retour au portfolio">
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="m-0 flex items-center gap-2 text-2xl font-bold sm:text-3xl">
                <UtensilsCrossed className="text-amber-400" size={26} /> Commande du jour
              </h1>
              <p className="m-0 text-xs text-gray-500">Chacun note son repas, on envoie un seul SMS au resto</p>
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
        <p className="m-0 flex items-center gap-2 font-semibold"><Lock size={16} className="text-amber-400" /> Accès réservé à l'équipe</p>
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
        <h2 className="m-0 text-lg font-semibold">Menu du jour</h2>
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
            <p className="m-0 text-xs text-gray-500">{extrairePlats(brouillon).length} plat(s) reconnu(s)</p>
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
            <div key={rubrique || '-'} className="space-y-1.5">
              {rubrique && <p className="m-0 text-xs font-medium uppercase tracking-wide text-gray-500">{rubrique}</p>}
              <div className="flex flex-wrap gap-2">
                {liste.map(({ nom, prix }) => {
                  const actif = choisis.includes(nom);
                  return (
                    <button
                      key={nom} type="button" onClick={() => onChoisir(nom)}
                      className={`${puce} ${actif ? 'border-amber-400 bg-amber-500/20 text-amber-200' : 'border-white/10 bg-white/5 text-gray-200 hover:border-amber-500/40'}`}
                    >
                      {actif ? <Check size={13} /> : <Plus size={13} />} {nom}
                      {prix != null && <span className="text-xs text-gray-500">{prixTexte(prix)}</span>}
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

function MaCommande({ nom, setNom, choisis, setChoisis, note, setNote, existante, onEnregistrer }) {
  const [autre, setAutre] = useState('');
  const [attente, setAttente] = useState(false);

  const ajouterAutre = () => {
    const plat = autre.trim();
    if (plat && !choisis.includes(plat)) setChoisis([...choisis, plat]);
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
      <h2 className="m-0 text-lg font-semibold">Ma commande</h2>
      <label className="block space-y-1">
        <span className="text-xs text-gray-400">Prénom</span>
        <input className={champ} value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ton prénom" maxLength={40} />
      </label>

      <div className="space-y-1">
        <span className="text-xs text-gray-400">Plats choisis</span>
        <div className="flex min-h-[38px] flex-wrap gap-2">
          {choisis.length === 0 && <span className="text-sm text-gray-600">Touche un plat du menu ou ajoute-le ci-dessous</span>}
          {choisis.map((plat) => (
            <span key={plat} className={`${puce} cursor-default border-amber-400/50 bg-amber-500/15 text-amber-100`}>
              {plat}
              <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-amber-200/70 hover:text-white" onClick={() => setChoisis(choisis.filter((p) => p !== plat))} aria-label={`Retirer ${plat}`}>
                <X size={14} />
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
        <span className="text-xs text-gray-400">Remarque (optionnel)</span>
        <input className={champ} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Sans oignons, sauce à part…" maxLength={300} />
      </label>

      <button type="submit" className={`${principal} w-full`} disabled={attente || !nom.trim() || (choisis.length === 0 && !note.trim())}>
        {attente ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
        {existante ? 'Mettre à jour ma commande' : 'Valider ma commande'}
      </button>
    </form>
  );
}

function Commandes({ commandes, onModifier, onSupprimer }) {
  return (
    <section className={`${carte} space-y-3`}>
      <h2 className="m-0 text-lg font-semibold">Commandes <span className="text-gray-500">({commandes.length})</span></h2>
      {commandes.length === 0 ? (
        <p className="m-0 text-sm text-gray-500">Personne n'a encore commandé.</p>
      ) : (
        <ul className="m-0 list-none space-y-2 p-0">
          {commandes.map((c) => (
            <li key={c.id} className="flex items-start justify-between gap-3 rounded-xl bg-black/30 px-3 py-2">
              <div className="min-w-0">
                <p className="m-0 font-medium">{c.nom}</p>
                <p className="m-0 text-sm text-gray-300">{c.plats.join(', ') || '—'}</p>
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

function Envoi({ commandes, resto, plats }) {
  const [modifie, setModifie] = useState(null);
  const [copie, setCopie] = useState(false);

  useEffect(() => setModifie(null), [resto.id]);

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
      <h2 className="m-0 text-lg font-semibold">Récap & envoi</h2>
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
            <p className="m-0 text-sm text-gray-300">
              Total estimé : <strong className="tabular-nums text-white">{prixTexte(total)}</strong>
              {sansPrix > 0 && <span className="text-gray-500"> + {sansPrix} produit(s) sans prix</span>}
            </p>
          )}
          <textarea className={`${champ} min-h-[200px] font-mono text-xs`} value={texte} onChange={(e) => setModifie(e.target.value)} />
          {modifie !== null && (
            <button type="button" className={secondaire} onClick={() => setModifie(null)}><RefreshCw size={14} /> Régénérer depuis les commandes</button>
          )}
          <div className="flex flex-wrap gap-2">
            <a href={lienSms(resto.telephone, texte)} className={`${principal} no-underline`}>
              <MessageSquare size={16} /> Envoyer à {resto.nom}
            </a>
            <button type="button" className={secondaire} onClick={copier}>
              {copie ? <Check size={16} /> : <Copy size={16} />} {copie ? 'Copié' : 'Copier le texte'}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

// Premier geste de la journée : le resto, le même pour tout le monde
function ChoixResto({ onChoisir }) {
  const [attente, setAttente] = useState(null);
  return (
    <section className={`${carte} space-y-3 text-center`}>
      <h2 className="m-0 text-lg font-semibold">Où commande-t-on aujourd'hui ?</h2>
      <p className="m-0 text-sm text-gray-400">Le choix vaut pour toute l'équipe et pour toute la journée.</p>
      <div className="mx-auto grid max-w-md gap-3 sm:grid-cols-2">
        {RESTOS.map((r) => (
          <button
            key={r.id} type="button" disabled={attente !== null}
            onClick={async () => { setAttente(r.id); await onChoisir(r); setAttente(null); }}
            className={`${bouton} flex-col border border-white/10 bg-white/5 py-5 text-white hover:border-amber-500/60 hover:bg-amber-500/10`}
          >
            {attente === r.id ? <Loader2 size={28} className="animate-spin text-amber-400" />
              : r.carte ? <Pizza size={28} className="text-amber-400" /> : <UtensilsCrossed size={28} className="text-amber-400" />}
            <span className="text-base font-semibold">{r.nom}</span>
            <span className="text-xs text-gray-500">{r.carte ? 'Carte fixe, déjà prête' : 'Menu du jour à coller'}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function BandeauResto({ resto, nbCommandes, onChanger }) {
  const changer = () => {
    const avertissement = nbCommandes
      ? `

${nbCommandes} commande(s) déjà passée(s) : elles seront gardées, mais le menu de ${resto.nom} sera effacé.`
      : '';
    if (window.confirm(`Changer le resto du jour pour toute l'équipe ?${avertissement}`)) onChanger();
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
      <p className="m-0 flex items-center gap-2 font-medium text-amber-100">
        {resto.carte ? <Pizza size={18} /> : <UtensilsCrossed size={18} />} Aujourd'hui : {resto.nom}
      </p>
      <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-xs text-amber-200/60 underline hover:text-amber-100" onClick={changer}>
        Changer de resto
      </button>
    </div>
  );
}

function Journee({ mdp, onDeconnecte }) {
  const [jour, setJour] = useState(aujourdhui);
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState('');
  const [nom, setNom] = useState(() => lireLocal(CLE_NOM));
  const [choisis, setChoisis] = useState([]);
  const [note, setNote] = useState('');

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

  const commandes = donnees?.jour === jour ? donnees.commandes : [];
  const { resto, corps } = useMemo(() => lireMenu(donnees?.menu), [donnees?.menu]);
  const plats = useMemo(() => extrairePlats(corps), [corps]);
  const existante = commandes.find((c) => c.nom.trim().toLowerCase() === nom.trim().toLowerCase());

  // Reprend la commande déjà passée sous ce prénom ; repart de zéro quand on quitte le prénom d'une commande existante
  const idPrecedent = useRef(null);
  useEffect(() => {
    if (existante) {
      setChoisis(existante.plats);
      setNote(existante.note);
    } else if (idPrecedent.current) {
      setChoisis([]);
      setNote('');
    }
    idPrecedent.current = existante?.id ?? null;
  }, [existante?.id, jour]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const basculer = (plat) => setChoisis((liste) => (liste.includes(plat) ? liste.filter((p) => p !== plat) : [...liste, plat]));

  const enregistrer = () => {
    ecrireLocal(CLE_NOM, nom.trim());
    return executer(() => api.commander(mdp, jour, nom.trim(), choisis, note.trim()));
  };

  const supprimer = (c) => {
    if (!window.confirm(`Supprimer la commande de ${c.nom} ?`)) return;
    executer(() => api.supprimer(mdp, c.id)).then((ok) => {
      if (ok && c.nom.toLowerCase() === nom.trim().toLowerCase()) {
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
      <div className="flex items-center justify-center gap-2">
        <button type="button" className={`${secondaire} px-2`} onClick={() => changerJour(-1)} aria-label="Jour précédent"><ChevronLeft size={18} /></button>
        <p className="m-0 min-w-[200px] text-center font-medium">
          {jourLisible(jour)}
          {jour === aujourdhui() && <span className="ml-2 rounded-full bg-amber-500/20 px-2 py-0.5 text-xs text-amber-300">aujourd'hui</span>}
        </p>
        <button type="button" className={`${secondaire} px-2`} onClick={() => changerJour(1)} aria-label="Jour suivant"><ChevronRight size={18} /></button>
      </div>

      {erreur && <p className="m-0 rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300">{erreur}</p>}

      {donnees?.jour !== jour ? (
        <div className="flex justify-center py-16 text-gray-500"><Loader2 className="animate-spin" /></div>
      ) : !resto ? (
        <ChoixResto onChoisir={(r) => executer(() => api.enregistrerMenu(mdp, jour, ecrireMenu(r, r.carte)))} />
      ) : (
        <>
        <BandeauResto
          resto={resto} nbCommandes={commandes.length}
          onChanger={() => executer(() => api.enregistrerMenu(mdp, jour, ''))}
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <Menu
              resto={resto} texte={corps} plats={plats} choisis={choisis} onChoisir={basculer}
              onEnregistrer={(texte) => executer(() => api.enregistrerMenu(mdp, jour, ecrireMenu(resto, texte)))}
            />
            <MaCommande
              nom={nom} setNom={setNom} choisis={choisis} setChoisis={setChoisis} note={note} setNote={setNote}
              existante={existante} onEnregistrer={enregistrer}
            />
          </div>
          <div className="space-y-4">
            <Commandes commandes={commandes} onModifier={modifier} onSupprimer={supprimer} />
            <Envoi commandes={commandes} resto={resto} plats={plats} />
          </div>
        </div>
        </>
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
