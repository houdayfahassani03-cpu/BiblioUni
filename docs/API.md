# API REST

Base : `http://127.0.0.1:5001/api`. Corps JSON. Les réponses métier utilisent généralement `success` et `data`, les erreurs `success: false` et `message`. Health utilise notamment `status`.

| Méthode | Route | Usage |
|---|---|---|
| GET | /health | Santé MongoDB et API |
| GET, POST | /lecteurs, /themes, /livres | Liste et création de chaque ressource |
| GET, PUT, DELETE | /lecteurs/:id, /themes/:id, /livres/:id | Consultation, modification, suppression |
| GET, POST | /emprunts | Liste et création |
| GET | /emprunts/retards | Retards |
| GET | /emprunts/:id | Détail |
| PATCH | /emprunts/:id/retour | Retour |
| PATCH | /emprunts/:id/annuler | Annulation |
| DELETE | /emprunts/:id | Suppression si annulé |
| GET, POST | /appreciations | Liste et création |
| GET | /appreciations/lecteur/:lecteurId | Favoris du lecteur |
| GET | /appreciations/livre/:livreId | Appréciations du livre |
| DELETE | /appreciations/:id | Retrait |
| GET | /dashboard | Tableau de bord global |
| GET | /dashboard/statistiques | Compteurs |
| GET | /dashboard/emprunts-mensuels | Historique mensuel |
| GET | /dashboard/top-livres | Top 5 |
| GET | /dashboard/retards | Retards |
| GET | /dashboard/repartition | Statuts |
| GET | /dashboard/livres-par-theme | Répartition thématique |
| GET | /sync/status | Santé et fraîcheur |
| GET | /recommandations/:lecteurId | Trois algorithmes |
| GET | /recommandations/:lecteurId/lectures-communes | Lectures communes |
| GET | /recommandations/:lecteurId/lecteurs-similaires | Lecteurs similaires |
| GET | /recommandations/:lecteurId/themes-favoris | Thèmes favoris |

Les recommandations acceptent `?limit=10` (1 à 50). Exemples de corps : lecteur `{ "nom": "Lecteur test" }`, thème `{ "nom": "Informatique" }`, livre `{ "titre": "Titre", "auteur": "Auteur", "themeIds": [] }`. Emprunt : lecteurId, livreId, dateRetourPrevue au format ISO 8601 futur. Appréciation : lecteurId et livreId. Utiliser des identifiants MongoDB existants.

Les suppressions référencées sont refusées ; les doublons d'appréciation et les doubles emprunts actifs sont interdits. Les erreurs de validation, absence et conflit sont signalées par les codes HTTP appropriés (400, 404, 409 selon le cas).
