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
