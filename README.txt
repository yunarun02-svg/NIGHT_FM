NIGHT_FM — version modulaire

Démarrage :
- Ouvrir ce dossier avec VS Code.
- Lancer index.html avec une extension de serveur local (par exemple Live Server).
- Ne pas ouvrir index.html directement en file:// : les modules JavaScript ES nécessitent un serveur local.

Organisation :
- index.html            structure HTML
- css/style.css         styles
- js/main.js            point d'entrée (charge les modules, démarre l'application)
- js/core/              utils.js (helpers), storage.js (IndexedDB v2), state.js (état partagé + bus d'événements)
- js/settings/          settings.js (couleur, clé Last.fm, options), backup.js (export / import JSON)
- js/library/           library.js (scan du dossier), tags.js (ID3 + cache), playlists.js, views.js
- js/player/            player.js (lecture, file, aléatoire), audio.js (bass boost, pulsation), errors.js (fichiers illisibles)
- js/interface/         tabs.js, table.js, queue.js, wishlist.js, toast.js
- js/recommendations/   lastfm.js (tracks similaires)
- js/stats/             tracker.js (comptage des écoutes), aggregate.js (calculs), view.js (onglet STATS)
- js/lyrics/            api.js (lrclib.net + cache), view.js (onglet PAROLES synchronisées)

Communication entre modules : état partagé dans core/state.js (objet S) et événements via bus.emit / bus.on
(la liste des événements est documentée en tête de state.js). Cela évite les dépendances circulaires.

Données :
- IndexedDB « nfm » (v2) : k (dossier musique), tags (cache ID3 + pochettes), lyrics (cache paroles), plays (écoutes).
- localStorage : réglages, mood, playlists, wishlist.
- ⚙ paramètres > EXPORTER / IMPORTER : sauvegarde JSON (l'import fusionne, il ne supprime rien).

Statistiques : une écoute compte après 30 s réellement écoutées (moitié de la durée si le morceau fait moins de 60 s).

Paroles : recherchées sur lrclib.net uniquement quand l'onglet PAROLES est ouvert (artiste + titre envoyés à ce service).
