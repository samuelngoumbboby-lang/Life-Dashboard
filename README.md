# Life Dashboard

Web app personnelle (PWA) : Carrière, Études, Argent, Sport. HTML, CSS et JavaScript sans dépendance ni étape de build.

## Lancer en local
```
cd life-dashboard
python3 -m http.server 8765
```
Puis ouvrir http://localhost:8765.

## Installer sur iPhone
1. Héberger le dossier en HTTPS (GitHub Pages, Netlify, Cloudflare Pages : glisser-déposer le dossier suffit).
2. Ouvrir l'URL dans Safari, Partager, « Sur l'écran d'accueil ».

## Données
- Stockées uniquement dans le navigateur de l'appareil (localStorage, clé `lifedash.v1`).
- Réglages et données, puis « Exporter JSON » pour sauvegarder ; « Importer JSON » pour restaurer ou changer d'appareil.
- Seule donnée préremplie : le point de départ de l'épargne (1 000 € au 11/12/2026).
- Ne jamais saisir de nom de client : utiliser un alias (Compte A, Compte B…).

## Structure
- `js/core.js` : modèle, calculs (moyennes, note à viser, épargne, priorités), testable sous Node.
- `js/app.js` : interface, navigation, panneaux de saisie, animations.
- `css/app.css` : direction artistique, verre translucide, responsive, réduction des animations.
- `sw.js` : fonctionnement hors ligne. Incrémenter `VERSION` à chaque mise en ligne.

## Plus tard (non codé)
- Synchro HubSpot : les entrées carrière portent `source: "manual"` pour permettre la fusion.
- Fitbit via Google Health API : même principe pour les séances.
