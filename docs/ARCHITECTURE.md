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
