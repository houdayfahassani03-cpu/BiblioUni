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
