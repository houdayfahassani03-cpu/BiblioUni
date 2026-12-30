# Synchronisation MongoDB vers Neo4j

Le pattern Transactional Outbox enregistre les changements métier et les événements sync dans la même transaction MongoDB. Le worker traite les événements pending et les erreurs arrivées à échéance, par lots de 50, avec un intervalle de 5 secondes dans la configuration testée.

Chaque événement porte une version par entité. Une transaction Neo4j vérifie SyncState, applique la projection si nécessaire et mémorise la version. MongoDB est ensuite informé du succès. Un événement déjà appliqué peut être rejoué sans répéter la modification métier. Les suppressions conservent les informations nécessaires à la projection.

Les erreurs sont persistées avec le nombre de tentatives, le message et la prochaine tentative. Le délai exponentiel commence à 5 secondes et est plafonné à 300 secondes. La lecture des données MongoDB utilise un snapshot lors de la projection.

Le statut `/api/sync/status` expose la santé des bases, la progression et la fraîcheur des recommandations. Une panne Neo4j ne doit pas empêcher les opérations MongoDB. Les recommandations signalent leur indisponibilité ou leur caractère potentiellement obsolète.

## Résultat et limite
Le 27 décembre 2026 : 10835 événements synchronisés, aucun en attente ni en erreur. La reprise après redémarrage Express est démontrée. La reprise automatique sans redémarrage reste à confirmer, car le processus Express a été retrouvé arrêté lors de tests de panne. Le mécanisme est conçu pour un seul worker actif ; le fonctionnement multi-worker n'est pas validé.
