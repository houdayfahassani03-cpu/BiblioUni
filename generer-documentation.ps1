$ErrorActionPreference = "Stop"
Set-Location (Join-Path $env:USERPROFILE "Desktop\Bibliotheque-Universitaire")
New-Item -ItemType Directory -Path docs -Force | Out-Null
$encoding = New-Object System.Text.UTF8Encoding($false)
$path = Join-Path (Get-Location) "README.md"
if ((Test-Path $path) -and (Get-Item $path).Length -gt 0) { Copy-Item $path "$path.bak" -Force }
$content = @'
# BiblioUni — Bibliothèque universitaire

Projet académique EMSI — gestion de bibliothèque et recommandation de livres.

## Fonctionnalités
Gestion des lecteurs, thèmes, livres, emprunts, retours, annulations, appréciations, tableau de bord et recommandations personnalisées. Le lecteur actif est sélectionné dans l'interface ; ce mécanisme ne constitue pas une authentification.

## Technologies
React, Vite, Tailwind CSS, Axios, Node.js, Express, Mongoose, MongoDB 8.0, Docker Compose, Neo4j et Cypher.

## Démarrage
Consulter [Installation](docs/INSTALLATION.md). Interface : http://localhost:5173 ; API : http://127.0.0.1:5001/api.

## Résultats observés
19/19 endpoints accessibles, 8/8 contrôles de cohérence, 10 835 événements synchronisés sans erreur le 27 décembre 2026. Jeu de charge : 10 014 emprunts lors du benchmark.

## Documentation
- [ARCHITECTURE](docs/ARCHITECTURE.md)
- [INSTALLATION](docs/INSTALLATION.md)
- [API](docs/API.md)
- [MONGODB](docs/MONGODB.md)
- [NEO4J](docs/NEO4J.md)
- [SYNCHRONISATION](docs/SYNCHRONISATION.md)
- [BENCHMARK](docs/BENCHMARK.md)
- [TESTS](docs/TESTS.md)

## Limites
Application de démonstration locale, sans authentification complète. Pagination côté client. Reprise après redémarrage démontrée ; reprise automatique sans redémarrage Express restant à confirmer. Ne pas exposer les services directement sur Internet.
'@
[System.IO.File]::WriteAllText($path, $content + "`r`n", $encoding)
Write-Host "[OK] README.md" -ForegroundColor Green
$path = Join-Path (Get-Location) "docs/ARCHITECTURE.md"
if ((Test-Path $path) -and (Get-Item $path).Length -gt 0) { Copy-Item $path "$path.bak" -Force }
$content = @'
# Architecture technique

```mermaid
flowchart TD
 R[React] --> E[Express REST]
 E --> M[mongos]
 M --> S1[shard1RS - 3 membres]
 M --> S2[shard2RS - 3 membres]
 M --> C[configRS - 3 membres]
 E --> N[Neo4j - recommandations]
 M --> O[Collection sync]
 O --> W[Worker de synchronisation]
 W --> N
```

MongoDB est la source de vérité. Neo4j constitue une projection destinée aux recommandations. Express assure la validation métier et les transactions ; React présente les données. Le backend sépare routes, contrôleurs, services, modèles, validateurs et worker.

Les transactions MongoDB regroupent les modifications métier et les événements de synchronisation. La projection Neo4j est asynchrone : il ne s'agit pas d'une transaction distribuée entre les deux moteurs. Le service de recommandations vérifie la disponibilité actuelle dans MongoDB.

Déploiement local : MongoDB sur Docker, Neo4j Desktop, backend et frontend dans des processus distincts.
'@
[System.IO.File]::WriteAllText($path, $content + "`r`n", $encoding)
Write-Host "[OK] docs/ARCHITECTURE.md" -ForegroundColor Green
$path = Join-Path (Get-Location) "docs/INSTALLATION.md"
if ((Test-Path $path) -and (Get-Item $path).Length -gt 0) { Copy-Item $path "$path.bak" -Force }
$content = @'
# Installation et démarrage

## Prérequis
Node.js compatible avec la version de Vite du projet (utiliser Node.js 22.12+ ou une version LTS compatible), npm, Docker Desktop, Neo4j Desktop, PowerShell. Vérifier les versions installées avec `node -v`, `npm -v`, `docker version`.

## MongoDB
Depuis la racine :
```powershell
cd infrastructure/mongodb
docker compose up -d
docker compose ps
Test-NetConnection 127.0.0.1 -Port 27020
```
Pour un cluster existant, ces commandes suffisent au redémarrage. Pour une installation vierge, initialiser les trois replica sets configRS, shard1RS et shard2RS avec les membres déclarés dans Compose, ajouter les deux shards via mongos, activer le sharding de la base et configurer la collection emprunts. Voir MONGODB.md. Ne pas réinitialiser un cluster déjà configuré.

## Neo4j
Démarrer une instance locale dans Neo4j Desktop, base neo4j, port Bolt 7687. Choisir un mot de passe privé.

## Backend
Dans backend, exécuter `npm ci` si package-lock.json existe (sinon `npm install`). Créer ou compléter `.env` sans écraser les paramètres existants :
```dotenv
PORT=5001
MONGODB_URI=mongodb://127.0.0.1:27020/g03_bibliotheque
NEO4J_URI=bolt://127.0.0.1:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=REMPLACER_PAR_LE_MOT_DE_PASSE_LOCAL
NEO4J_DATABASE=neo4j
SYNC_ENABLED=true
SYNC_INTERVAL_MS=5000
SYNC_BATCH_SIZE=50
SYNC_RETRY_BASE_MS=5000
SYNC_RETRY_MAX_MS=300000
```
Exécuter `npm run dev` et conserver le terminal ouvert. Vérifier `Invoke-RestMethod http://127.0.0.1:5001/api/health`.

## Frontend
Dans frontend, installer les dépendances comme pour le backend. Configurer `.env` :
```dotenv
VITE_API_URL=http://localhost:5001/api
```
Exécuter `npm run dev`, ouvrir http://localhost:5173. Compiler avec `npm run build`.

## Précautions
Ne jamais publier les fichiers .env ni lancer `docker compose down -v` sur les données à conserver. Les étapes d'initialisation vierge doivent être adaptées au fichier Compose réellement livré.
'@
[System.IO.File]::WriteAllText($path, $content + "`r`n", $encoding)
Write-Host "[OK] docs/INSTALLATION.md" -ForegroundColor Green
$path = Join-Path (Get-Location) "docs/API.md"
if ((Test-Path $path) -and (Get-Item $path).Length -gt 0) { Copy-Item $path "$path.bak" -Force }
$content = @'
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
'@
[System.IO.File]::WriteAllText($path, $content + "`r`n", $encoding)
Write-Host "[OK] docs/API.md" -ForegroundColor Green
$path = Join-Path (Get-Location) "docs/MONGODB.md"
if ((Test-Path $path) -and (Get-Item $path).Length -gt 0) { Copy-Item $path "$path.bak" -Force }
$content = @'
# MongoDB distribué

Base `g03_bibliotheque`, accès via mongos sur le port hôte 27020. Deux shards de trois membres chacun et un replica set de configuration de trois membres. La réplication fournit la redondance ; le sharding répartit les données.

| Collection | Champs principaux |
|---|---|
| lecteurs | _id, nom, email facultatif |
| themes | _id, nom |
| livres | _id, titre, auteur, themeIds, disponible |
| emprunts | _id, lecteurId, livreId, dateEmprunt, dateRetourPrevue, dateRetourEffective, statut |
| appreciations | _id, lecteurId, livreId, dateCreation |
| sync | typeEntite, entiteId, operation, version, etat, dates, payload, informations de retry |

La clé de sharding des emprunts est `{ lecteurId: "hashed" }`. Les statuts sont en_cours, retourne et annule. Un retard est calculé sur un emprunt actif dont la date prévue est dépassée.

## Index
- emprunts : lecteurId hashed ; lecteurId ascendant + dateEmprunt descendant ; statut + dateRetourPrevue ascendants.
- appreciations : index unique lecteurId + livreId.
- sync : unicité typeEntite + entiteId + version ; index de suivi des états et des dates.

## Vérification
```javascript
sh.status()
use g03_bibliotheque
db.emprunts.getShardDistribution()
db.emprunts.getIndexes()
db.appreciations.getIndexes()
```
Sur une installation vierge, après initialisation des replica sets, ajouter les shards depuis mongos avec `sh.addShard("shard1RS/shard1a:27018,shard1b:27018,shard1c:27018")` et l'équivalent shard2RS. Puis `sh.enableSharding("g03_bibliotheque")` et `sh.shardCollection("g03_bibliotheque.emprunts", {lecteurId: "hashed"})`. Vérifier les noms et ports internes dans Compose avant exécution.
'@
[System.IO.File]::WriteAllText($path, $content + "`r`n", $encoding)
Write-Host "[OK] docs/MONGODB.md" -ForegroundColor Green
$path = Join-Path (Get-Location) "docs/NEO4J.md"
if ((Test-Path $path) -and (Get-Item $path).Length -gt 0) { Copy-Item $path "$path.bak" -Force }
$content = @'
# Neo4j et recommandations

Nœuds métier : Lecteur(id, nom), Livre(id, titre, disponible), Theme(id, nom). Identifiants identiques à MongoDB, contraintes d'unicité par label. SyncState conserve les versions appliquées.

```mermaid
flowchart LR
 L[Lecteur] -->|A_LU| B[Livre]
 L -->|AIME| B
 B -->|TRAITE_DE| T[Theme]
```

A_LU représente une paire lecteur-livre ayant au moins un emprunt retourné. Les propriétés nombreLectures et dateDerniereLecture sont recalculées. AIME représente une appréciation et TRAITE_DE la classification thématique.

## Algorithmes
1. Lectures communes : score égal au nombre de lecteurs distincts ayant une lecture commune et ayant lu le candidat.
2. Lecteurs similaires : même principe avec au moins deux livres communs.
3. Thèmes favoris : score égal au nombre de thèmes favoris distincts couverts par le candidat ; exclusion des livres déjà appréciés.

Les trois algorithmes excluent les livres déjà lus. MongoDB filtre les candidats inexistants ou indisponibles et fournit les titres et auteurs actuels. Le score décroissant détermine le classement, puis l'identifiant départage les égalités.

## Contrôle
```cypher
MATCH (n) RETURN labels(n) AS labels, count(n) AS total;
MATCH ()-[r]->() RETURN type(r) AS relation, count(r) AS total;
```
Dernier contrôle : 516 lecteurs, 209 livres, 19 thèmes, 414 TRAITE_DE, 7 AIME, 9410 A_LU et 10773 SyncState.
'@
[System.IO.File]::WriteAllText($path, $content + "`r`n", $encoding)
Write-Host "[OK] docs/NEO4J.md" -ForegroundColor Green
$path = Join-Path (Get-Location) "docs/SYNCHRONISATION.md"
if ((Test-Path $path) -and (Get-Item $path).Length -gt 0) { Copy-Item $path "$path.bak" -Force }
$content = @'
# Synchronisation MongoDB vers Neo4j

Le pattern Transactional Outbox enregistre les changements métier et les événements sync dans la même transaction MongoDB. Le worker traite les événements pending et les erreurs arrivées à échéance, par lots de 50, avec un intervalle de 5 secondes dans la configuration testée.

Chaque événement porte une version par entité. Une transaction Neo4j vérifie SyncState, applique la projection si nécessaire et mémorise la version. MongoDB est ensuite informé du succès. Un événement déjà appliqué peut être rejoué sans répéter la modification métier. Les suppressions conservent les informations nécessaires à la projection.

Les erreurs sont persistées avec le nombre de tentatives, le message et la prochaine tentative. Le délai exponentiel commence à 5 secondes et est plafonné à 300 secondes. La lecture des données MongoDB utilise un snapshot lors de la projection.

Le statut `/api/sync/status` expose la santé des bases, la progression et la fraîcheur des recommandations. Une panne Neo4j ne doit pas empêcher les opérations MongoDB. Les recommandations signalent leur indisponibilité ou leur caractère potentiellement obsolète.

## Résultat et limite
Le 27 décembre 2026 : 10835 événements synchronisés, aucun en attente ni en erreur. La reprise après redémarrage Express est démontrée. La reprise automatique sans redémarrage reste à confirmer, car le processus Express a été retrouvé arrêté lors de tests de panne. Le mécanisme est conçu pour un seul worker actif ; le fonctionnement multi-worker n'est pas validé.
'@
[System.IO.File]::WriteAllText($path, $content + "`r`n", $encoding)
Write-Host "[OK] docs/SYNCHRONISATION.md" -ForegroundColor Green
$path = Join-Path (Get-Location) "docs/BENCHMARK.md"
if ((Test-Path $path) -and (Get-Item $path).Length -gt 0) { Copy-Item $path "$path.bak" -Force }
$content = @'
# Benchmark MongoDB

Mesures locales sur 10014 documents emprunts. Les temps sont indicatifs et ne constituent pas une moyenne statistique.

| Shard | Documents | Part approximative |
|---|---:|---:|
| shard1RS | 5016 | 50,09 % |
| shard2RS | 4998 | 49,91 % |

| Requête | Avant | Après | Documents examinés avant / après |
|---|---:|---:|---:|
| Historique lecteur | 2 ms | 1 ms | 1 / 1 |
| Emprunts en retard | 6 ms | 1 ms | 10014 / 40 |

L'index statut + dateRetourPrevue réduit de 99,60 % les documents examinés pour les retards, avec 40 résultats identiques. Le plan passe de COLLSCAN à IXSCAN. Pour l'historique, le lecteur testé n'avait qu'un emprunt : aucune réduction des documents examinés n'est démontrée. Le plan observé contient encore SORT ; il faut tester un lecteur possédant davantage d'emprunts avant de conclure sur le gain de l'index composé.

## Reproduction
Utiliser le jeu de données de charge existant ou le script de génération livré, puis comparer `explain("executionStats")` avant et après indexation sur un environnement de test. Conserver le même filtre, la même date de référence et le même tri. Ne pas supprimer les index de l'environnement principal uniquement pour reproduire le benchmark.
'@
[System.IO.File]::WriteAllText($path, $content + "`r`n", $encoding)
Write-Host "[OK] docs/BENCHMARK.md" -ForegroundColor Green
$path = Join-Path (Get-Location) "docs/TESTS.md"
if ((Test-Path $path) -and (Get-Item $path).Length -gt 0) { Copy-Item $path "$path.bak" -Force }
$content = @'
# Tests et validation

## Résultats observés
| Contrôle | Résultat |
|---|---|
| Endpoints REST GET | 19/19 accessibles |
| Calcul du délai retry | 9/9 |
| Transactions Neo4j versionnées | 6/6 |
| Recommandations sur jeu dédié | 12/12 |
| Disponibilité des recommandations | 10/10 |
| Cohérence MongoDB/Neo4j après charge | 8/8 |
| Synchronisation finale | 10835/10835, 0 erreur |
| Compilation Vite | Réussie en 2,73 s |

## Scripts
Depuis backend : `node src/testRetry.js`, `node src/testGraphTransaction.js`, `node src/testGraphConsistency.js`. Les scripts de recommandations utilisent le manifeste du jeu dédié : `node src/testRecommandations.js seed-REC-cb9aef14.json` et `node src/testDisponibiliteRecommandations.js seed-REC-cb9aef14.json`. Leurs résultats historiques précèdent la charge massive ; ne pas supposer que les scores attendus restent identiques après modification des données.

Depuis frontend : `npm run build`.

## Réserves
Les 19 tests GET ne couvrent pas toutes les règles métier. Les tests de concurrence, la reprise sans redémarrage Express et la validation exhaustive des opérations CRUD restent à compléter. Le build JavaScript de 859,63 Ko (254,59 Ko gzip) produit un avertissement non bloquant de taille ; le découpage dynamique des pages est une amélioration possible.
'@
[System.IO.File]::WriteAllText($path, $content + "`r`n", $encoding)
Write-Host "[OK] docs/TESTS.md" -ForegroundColor Green
Write-Host "DOCUMENTATION COMPLETE" -ForegroundColor Green
