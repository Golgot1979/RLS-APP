# PRD — RLS Facility Sàrl · Devis Hors-Ligne (PWA)

## Original problem statement
Application PWA hors-ligne pour créer, sauvegarder, signer et envoyer par email des devis (déménagement / services à domicile / nettoyage). Un seul appareil, un seul utilisateur, tout stocké localement. Envoi email via l'app mail native du device (Web Share API) ou fallback mailto sur desktop. Logo entreprise et CGV PDF intégrés en dur dans l'application.

## User inputs / choices (2026-02-01)
- **Taux TVA** : 8,1% (Suisse)
- **Devise** : CHF
- **Entreprise** : RLS Facility Sàrl — "La propreté, c'est nous !"
- **Sécurité** : PIN à 4 chiffres au démarrage (créé au 1er lancement)
- **Objet mail par défaut** : "Votre devis {N°} - RLS Facility Sàrl"
- **Corps mail par défaut** : "Bonjour {prénom}, Veuillez trouver ci-joint votre devis (N° {N°}) d'un montant de {total} TTC. …"
- **Assets fournis** : `logo.png`, `cgv.pdf` intégrés dans `/public/`

## Architecture
- **Frontend** : React 19 + React Router 7 + Tailwind + shadcn/ui + framer-motion + lucide-react + sonner
- **Stockage local** : IndexedDB via `idb` (stores : `quotes`, `settings`)
- **PDF** : `jsPDF` (devis) + `pdf-lib` (merge CGV pages)
- **Signature** : `signature_pad` sur canvas HTML5
- **PWA** : `manifest.json` + `service-worker.js` (cache-first pour statiques, network-first pour navigation)
- **Envoi** : Web Share API (level 2 files) → app mail native, fallback download+mailto
- **Backend** : FastAPI intact (template, non utilisé — synchro cloud possible en V2)

## User personas
- **Commercial en clientèle** (déménagement / services / nettoyage). Souvent mobile, sans réseau chez le client.

## Core requirements (static)
- 100% offline dès l'installation PWA (Service Worker + IndexedDB + PDF client)
- Un seul utilisateur local, un seul appareil (multi-utilisateur non requis)
- Mobile-first (utilisation sur téléphone/tablette)
- Génération PDF conforme avec logo + CGV
- Signature tactile obligatoire pour marquer un devis comme "signé"

## Implemented (2026-02-01)
- ✅ PWA installable (manifest + SW), icône logo, mode standalone
- ✅ Écran PinLock 4 chiffres (création / confirmation / déverrouillage / verrouillage)
- ✅ Dashboard : stats (nb devis, signés, total TTC), recherche, liste avec dupliquer/ouvrir/supprimer
- ✅ Éditeur de devis : infos client (Nom, adresse, NPA, localité, tél, email), intervention (date, adresses départ/arrivée), prestations dynamiques, pièces + meubles imbriqués (Accordion + Dropdown catégories), formules (Standard/Plus/Premium) avec prix éditables et checkbox
- ✅ Calcul temps réel HT / TVA 8.1% / TTC + remise + override manuel avec badge "Ajusté"
- ✅ Signature tactile canvas + case CGV
- ✅ Notes internes
- ✅ Export PDF (jsPDF) avec logo + en-tête + tableau + totaux + signature + CGV annexées (pdf-lib merge)
- ✅ Envoi email : Web Share API (mobile) → app mail native avec PDF joint, fallback download + mailto (desktop)
- ✅ Vue devis : récapitulatif, statut Signé/Brouillon, actions PDF/Envoyer/Dupliquer/Supprimer/Éditer
- ✅ Réglages : toggle PIN, réinitialiser PIN
- ✅ Indicateur en ligne / hors ligne + bouton "Installer l'app"

## Implemented (2026-02-01 · iteration 2)
- ✅ **Écran Réglages Entreprise** éditable : nom, tagline, adresse complète (rue + NPA + localité), téléphone, email, site web, IBAN, N° TVA. Persistance IndexedDB, propagation immédiate à l'en-tête Dashboard, PDF (header + footer) et emails.
- ✅ **Compteur séquentiel** de devis : `DEV-YYYY-####` incrémenté à chaque nouveau devis (et à chaque duplication), remise à zéro chaque année, bouton "Réinitialiser le compteur" dans Réglages, affichage du prochain numéro.
- ✅ **Export/Import JSON** : export de tous les devis + réglages + compteur dans un fichier `rls-devis-export-YYYY-MM-DD.json`, import avec choix MERGE (fusion) ou REPLACE (remplacement) + protection anti-régression sur le compteur.

## Prioritized backlog (post V1)
- **P1** — Édition en profondeur des informations entreprise (adresse, IBAN, N° TVA, contact) directement depuis Réglages, avec mise à jour instantanée du PDF
- **P1** — Numérotation automatique séquentielle des devis (compteur en Settings) au lieu d'aléatoire
- **P2** — Verrouillage automatique quand l'app passe en background (visibilitychange)
- **P2** — Export CSV/JSON de tous les devis pour sauvegarde ou passage sur nouvel appareil
- **P2** — Statistiques par période (mois/trimestre) + graphique
- **P2** — Modèles de devis pré-remplis (déménagement type T2, nettoyage fin de bail, etc.)
- **P3** — Synchro cloud optionnelle (backend FastAPI + MongoDB déjà prêt)
- **P3** — Multi-appareils / multi-utilisateurs (avec auth)
- **P3** — Génération automatique du numéro de devis basé sur la date/année

## Next tasks
1. Ajouter écran "Réglages entreprise" éditable (adresse, IBAN, N° TVA)
2. Compteur séquentiel de devis
3. Verrou automatique sur visibilitychange
