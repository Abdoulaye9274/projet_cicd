# Projet CI/CD — Mise en production d'une application Docker

Mini serveur HTTP Node.js conteneurisé, testé, publié et déployé automatiquement.

- **Application en ligne** : https://projet-cicd.onrender.com _(à remplacer par l'URL Render réelle)_
- **Registry** : GitHub Container Registry — `ghcr.io/abdoulaye9274/projet_cicd`
- **Hébergement** : Render (Web Service basé sur une image Docker)

| Route      | Réponse                                   |
| ---------- | ----------------------------------------- |
| `/`        | Message de bienvenue                      |
| `/health`  | `OK` (utilisé par Docker et Render)       |
| `/version` | Version déployée (tag Git, ex : `v1.2.0`) |

## Pipeline

```
Code modifié → Tests → Image Docker → Registry (GHCR) → Déploiement Render → Application accessible
```

| Workflow                        | Déclencheur              | Rôle                                                                    |
| ------------------------------- | ------------------------ | ----------------------------------------------------------------------- |
| `.github/workflows/ci.yml`      | push / pull request      | Tests + construction de l'image. Un échec bloque la PR.                 |
| `.github/workflows/release.yml` | push d'un tag `vX.Y.Z`   | Tests, publication de l'image, release GitHub, déploiement, rollback.   |
| `.github/workflows/deploy.yml`  | appelé par les autres    | Déploie une version précise sur Render et vérifie qu'elle est en ligne. |
| `.github/workflows/rollback.yml`| manuel (`workflow_dispatch`) | Redéploie une version précédente.                                   |

Déroulement d'une release `v1.2.0` :

1. `test` : `npm ci` + `npm test`. Si un test échoue, rien n'est publié.
2. `publish` : construit l'image avec `APP_VERSION=v1.2.0` et la pousse sur GHCR avec les tags `v1.2.0`, `v1.2`, `sha-<commit>` et `latest`, puis crée la release GitHub.
3. `deploy` : vérifie que l'image existe, appelle le deploy hook Render avec l'image `:v1.2.0`, puis interroge `/version` et `/health` jusqu'à ce que `v1.2.0` réponde (15 min max).
4. `rollback` : uniquement si `deploy` échoue, redéploie automatiquement la version qui était en ligne avant (ou, à défaut, le tag précédent).

## Configuration initiale (une seule fois)

### 1. Rendre l'image accessible à Render

Après la première release, aller dans **GitHub > Profil > Packages > projet_cicd > Package settings** et passer la visibilité en **Public**.
(Alternative : garder le package privé et ajouter dans Render un _Registry Credential_ GHCR avec un token `read:packages`.)

### 2. Créer le service Render

1. **New > Web Service > Existing Image**, image : `ghcr.io/abdoulaye9274/projet_cicd:v1.0.0`.
2. Instance **Free**, région au choix.
3. **Settings > Health Check Path** : `/health` — si la nouvelle version ne répond pas, Render garde l'ancienne en ligne.
4. **Settings > Deploy Hook** : copier l'URL (elle contient une clé, c'est un secret).

### 3. Secrets et variables GitHub

Dans **Settings > Environments**, créer l'environnement `production` (on peut y restreindre les déploiements aux tags `v*` et exiger une approbation).

| Type                          | Nom                      | Valeur                                       |
| ----------------------------- | ------------------------ | -------------------------------------------- |
| Secret (environnement `production`) | `RENDER_DEPLOY_HOOK_URL` | URL du deploy hook Render              |
| Variable (dépôt)              | `RENDER_APP_URL`         | `https://<service>.onrender.com` (sans `/` final) |

L'authentification au registry utilise le `GITHUB_TOKEN` généré par GitHub pour chaque job (permissions minimales : `contents: read`, `packages: write` seulement là où c'est nécessaire). Aucun identifiant n'est écrit dans le code.

## Publier une nouvelle version

```bash
git checkout main
git pull
git tag v1.2.0
git push origin v1.2.0
```

Suivre l'exécution dans l'onglet **Actions > Release - Publication et déploiement**, puis vérifier :

```bash
curl https://<service>.onrender.com/version   # → v1.2.0
```

## Revenir à la version précédente

**Automatiquement** : si la vérification après déploiement échoue, le job `rollback` de la release redéploie la version précédente.

**Manuellement depuis GitHub** : **Actions > Rollback - Retour à une version précédente > Run workflow**

- champ `version` vide : redéploie le tag qui précède la version actuellement en ligne ;
- champ `version` rempli (ex : `v1.0.0`) : redéploie exactement cette version.

Ou en ligne de commande :

```bash
gh workflow run rollback.yml                    # version précédente
gh workflow run rollback.yml -f version=v1.0.0  # version précise
```

Le rollback n'a pas besoin de reconstruire quoi que ce soit : il redéploie l'image déjà publiée sur GHCR, puis fait pointer `latest` sur cette version.

**En dernier recours, depuis Render** : **Events**, choisir un déploiement précédent puis **Rollback**.

## Lancer en local

```bash
npm ci
npm test
docker build --build-arg APP_VERSION=dev -t projet-cicd .
docker run --rm -p 3000:3000 projet-cicd
```
