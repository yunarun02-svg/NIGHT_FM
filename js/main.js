// Point d'entrée de NIGHT_FM : charge les modules (chacun branche ses propres événements) puis démarre.
import './core/state.js';
import { applyCfg } from './settings/settings.js';
import './settings/backup.js';
import './interface/toast.js';
import './player/audio.js';
import './player/player.js';
import './player/errors.js';
import './library/tags.js';
import { restoreLibrary } from './library/library.js';
import './library/views.js';
import { renderPls } from './library/playlists.js';
import { renderTable } from './interface/table.js';
import './interface/tabs.js';
import './interface/queue.js';
import './interface/wishlist.js';
import './recommendations/lastfm.js';
import { loadPlays } from './stats/tracker.js';
import './stats/view.js';
import './lyrics/view.js';

applyCfg();renderPls();renderTable();
loadPlays().finally(restoreLibrary);
