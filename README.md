# Fleet Management Platform

[![CI](https://github.com/saraaitohadou/projet_finale/actions/workflows/ci.yml/badge.svg)](https://github.com/saraaitohadou/projet_finale/actions/workflows/ci.yml)

A microservices platform to manage a vehicle fleet: vehicles, drivers, fuel and maintenance.

**Team project (4 contributors).** Sara Ait Ohadou was project lead and owned the driver (Chauffeur) service.

## Architecture

```mermaid
flowchart LR
  UI[React frontends] --> V[Vehicle - PHP]
  UI --> D[Driver - FastAPI]
  UI --> F[Fuel - FastAPI]
  UI --> M[Maintenance - Laravel]
  V --> DB[(Shared MySQL 8)]
  D --> DB
  F --> DB
  M --> DB
```

| Service | Folder | Port |
|---|---|---|
| Vehicle | `module-vehicule` | 8001 |
| Driver | `module-chauffeur` | 8002 |
| Fuel | `module-carburant` | 8003 |
| Maintenance | `module-entretien` | 8004 |
| Web portal | `frontend-portail` | 5170 |
| Vehicle / Driver / Fuel / Maintenance UIs | | 5173 / 5174 / 5175 / 5176 |
| phpMyAdmin | | 8081 |

## Design decisions

- **One shared database.** The four services share the `gestion_flotte` MySQL database. This deliberately departs from the "one database per service" recommendation in the project specification. Do not add per-service databases.
- **Service-to-service calls** go over HTTP, authenticated with `SERVICE_API_KEY`. Users are authenticated with a shared JWT secret.
- **Vehicle status sync** from maintenance uses a saga/outbox approach.

## Getting started

Requirements: Docker with Docker Compose.

```bash
cp .env.example .env
```

In `.env`, change every password and secret, and set `APP_KEY` (`echo "base64:$(openssl rand -base64 32)"`).

The maintenance image depends on a base image that only exists locally, so start the other services like this:

```bash
docker compose up --build vehicule-service chauffeur-service carburant-service frontend-portail frontend-vehicule frontend-carburant
docker compose up --build --no-deps frontend-chauffeur   # in a second terminal
```

Then open http://localhost:5170.

## Tests

```bash
cd module-chauffeur && pip install -r requirements.txt && python -m pytest test_unitaires_chauffeur.py
cd module-carburant && pip install -r requirements.txt && python -m pytest
cd frontend-entretien && npm install && node --test tests/*.test.mjs
```

## Continuous integration

GitHub Actions runs on every push and pull request: driver and fuel service tests, maintenance frontend tests, and Docker builds for every service except maintenance.

## Known limitations

- The maintenance service does not build from a fresh clone.
- CI does not run the PHP tests, the Cypress tests or the driver authentication integration test.
