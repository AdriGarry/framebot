# Correction XSS des logs de l'UI (TODO n°3)

## Intention
`formatLog` (src/web/js/app.js) renvoie du HTML construit à partir de lignes de log brutes, injecté via `trustAsHtml` / `ng-bind-html`. Les logs contiennent du texte externe (TTS, voicemail, requêtes inconnues) : XSS exécutée chez l'admin connecté.

## Objectifs / non-objectifs
- Objectif : plus aucun HTML issu d'un log n'est interprété ; seuls les liens générés par `formatLog` (IP, géolocalisation) restent actifs.
- Non-objectif : le filtre `markdown` (source `/about` = `README.md` du dépôt, de confiance) n'est pas modifié ; pas de nouvelle dépendance (ngSanitize/DOMPurify).

## Approches
1. Échapper la ligne avant les regex (choisie) : simple, sans dépendance.
2. ngSanitize / DOMPurify : écartée, dépendance embarquée inutile.

## Design
- `src/web/js/logFormat.js` : fonctions pures `escapeHtml`, `formatLogLine(logLine, fullLog, constants)`, exportées en CommonJS via garde `typeof module`, chargées par `<script>` dans `index.html`.
- `escapeHtml` (`& < > " '`) appelé en premier ; IP passée par `encodeURIComponent` dans le `href`.
- Le filtre Angular `formatLog` délègue à cette fonction.
- Tests : `src/test/unit/LogFormat.test.js`.

## Laissé au builder
Détails d'implémentation du découpage et de l'accès aux constantes (regex) depuis le module pur.
