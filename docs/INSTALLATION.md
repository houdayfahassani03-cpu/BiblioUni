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
