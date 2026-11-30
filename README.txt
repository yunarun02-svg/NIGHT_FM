NIGHT_FM — version organisée

Démarrage :
- Ouvrir ce dossier avec VS Code.
- Lancer index.html avec une extension de serveur local (par exemple Live Server).
- Ne pas ouvrir index.html directement en file:// : les modules JavaScript ES nécessitent un serveur local.

Organisation :
- index.html : structure HTML
- css/style.css : styles
- js/main.js : point d'entrée
- js/app.js : logique actuelle de l'application
- js/core/utils.js : fonctions utilitaires partagées
- js/core/storage.js : accès IndexedDB

Les dossiers settings/, library/, player/, interface/ et recommendations/ sont réservés
aux prochaines extractions de fonctionnalités. La logique d'origine est conservée dans
app.js lors de cette première migration afin de préserver le fonctionnement de NIGHT_FM.
