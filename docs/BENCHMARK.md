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
