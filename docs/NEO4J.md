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
