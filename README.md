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
