# BingeBox — Cloud-Native Movie Discovery Platform

BingeBox is a movie discovery and watchlist web application built and deployed using modern cloud-native and DevOps technologies. The project demonstrates application containerization, CI validation, container image management, and Kubernetes-based deployment on Google Kubernetes Engine (GKE).

> **Project scope:** BingeBox is a movie catalog and discovery interface. It does not provide movie streaming or playback.

## Application Overview

The frontend provides a streaming-platform-inspired interface with:

- Movie catalog featuring popular titles and artwork.
- Search and genre-based filtering.
- Movie detail views.
- Personal watchlist functionality.
- Responsive, dark-themed user interface.

Movie artwork is loaded from TMDB image CDN URLs, so internet access is required for the artwork to display.

## Technology Stack

| Area                       | Technologies                 |
| -------------------------- | ---------------------------- |
| Frontend                   | React, TypeScript, Vite      |
| Backend                    | Node.js, Express, TypeScript |
| Database                   | PostgreSQL                   |
| ORM                        | Prisma                       |
| Containerization           | Docker, multi-stage builds   |
| CI                         | Jenkins                      |
| Security scanning          | Trivy                        |
| Orchestration              | Kubernetes, GKE              |
| Container registry         | Google Artifact Registry     |
| Package management         | pnpm                         |
| Web server / reverse proxy | Nginx                        |
| Cloud platform             | Google Cloud Platform        |

## Architecture

```mermaid
flowchart TD
    U[User / Browser]
    N[Nginx Frontend Container]
    F[React + TypeScript Application]
    B[Node.js / Express Backend]
    P[(PostgreSQL)]
    G[Google Kubernetes Engine]
    A[Google Artifact Registry]
    J[Jenkins CI Pipeline]
    T[Trivy Security Scanner]
    H[GitHub Repository]

    U --> N
    N --> F
    N -->|API requests| B
    B --> P

    H --> J
    J --> T
    J -->|Docker image builds| A
    A -->|Image pulls| G
    G --> N
    G --> B
    G --> P
```

## Repository Structure

```text
.
├── backend/
│   ├── prisma/
│   ├── src/
│   ├── Dockerfile
│   └── entrypoint.sh
├── frontend/
│   ├── src/
│   │   └── pages/
│   │       └── bingebox/
│   ├── Dockerfile
│   └── nginx.conf
├── packages/
│   └── shared/
├── k8s/
│   └── base/
│       ├── namespace.yaml
│       ├── configmap.yaml
│       ├── postgres.yaml
│       ├── backend.yaml
│       ├── frontend.yaml
│       └── kustomization.yaml
├── Jenkinsfile
├── docker-compose.yml
├── pnpm-workspace.yaml
└── README.md
```

## Run Locally

### Prerequisites

- Node.js 22 or later
- pnpm 11 or later
- Docker and Docker Compose

### Start the application

```bash
git clone https://github.com/abhishekjh23/node-react-monorepo.git
cd node-react-monorepo

pnpm run setup
docker compose up
```

The local Docker Compose setup uses the repository's configuration and environment files.

| Component | Local URL             |
| --------- | --------------------- |
| Frontend  | http://localhost:8080 |
| Backend   | http://localhost:3000 |

For frontend development:

```bash
pnpm install
pnpm --filter @app/frontend dev
```

## Docker Image Builds

The frontend and backend use separate multi-stage Dockerfiles.

Build the backend:

```bash
docker build -f backend/Dockerfile -t bingebox-backend:local .
```

Build the frontend:

```bash
docker build \
  -f frontend/Dockerfile \
  --build-arg VITE_BACKEND_URL= \
  -t bingebox-frontend:local .
```

The frontend image uses Nginx to serve the production build and proxy API requests to the backend service.

## Jenkins CI Pipeline

The Jenkins pipeline is defined in the `Jenkinsfile`.

Current pipeline stages:

1. Checkout source code from GitHub.
2. Verify the build environment.
3. Install dependencies using the frozen pnpm lockfile.
4. Run TypeScript type checks.
5. Execute automated tests.
6. Build the backend application.
7. Build frontend and backend Docker images.

The Jenkins agent runs through a Windows-to-WSL integration on the development machine.

## Security Scanning

Trivy is used to inspect application dependencies and container images.

The project includes dependency vulnerability remediation using pnpm overrides.

Security scanning is part of the development workflow. It should not be interpreted as a guarantee that every dependency or container image is vulnerability-free.

## Kubernetes Deployment on GKE

The application was deployed to Google Kubernetes Engine using Kubernetes manifests.

The deployment includes:

| Kubernetes resource    | Purpose                                        |
| ---------------------- | ---------------------------------------------- |
| Namespace              | Isolates BingeBox resources                    |
| ConfigMap              | Stores non-sensitive application configuration |
| Secret                 | Supplies PostgreSQL credentials                |
| Frontend Deployment    | Runs the Nginx frontend container              |
| Backend Deployment     | Runs the Express API                           |
| PostgreSQL StatefulSet | Runs the database                              |
| ClusterIP Services     | Enables internal service communication         |
| PersistentVolumeClaim  | Provides PostgreSQL persistent storage         |

### Deploy the application

Configure Google Cloud authentication and obtain cluster credentials:

```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID

gcloud container clusters get-credentials YOUR_CLUSTER_NAME \
  --region YOUR_REGION
```

Create the namespace and database credentials Secret before applying the application manifests.

The Secret must be created securely and must not be committed to Git.

```bash
kubectl create namespace bingebox
```

After creating the required `postgres-secret` in the `bingebox` namespace, deploy:

```bash
kubectl apply -k k8s/base/
```

Check deployment status:

```bash
kubectl get pods -n bingebox
kubectl get deployments -n bingebox
kubectl get services -n bingebox
```

Access the frontend locally through port forwarding:

```bash
kubectl port-forward -n bingebox svc/frontend 8095:80
```

Open:

```text
http://localhost:8095
```

## Key DevOps Practices Demonstrated

- Git-based source code management.
- Jenkins declarative CI pipeline.
- Automated type checking and unit tests.
- Docker multi-stage image builds.
- Dependency and container vulnerability scanning.
- Container image storage in Google Artifact Registry.
- Kubernetes application deployment and service discovery.
- ConfigMaps and Kubernetes Secrets.
- Health probes and resource requests/limits.
- Persistent storage for PostgreSQL.
- Application troubleshooting and deployment validation.

## Important Production Considerations

This project is a learning and portfolio environment, not a production-hardened service.

Before production use, the following improvements would be required:

- Replace the development authentication stub with a real identity provider and JWT verification.
- Move application caching and rate limiting to a shared service such as Redis.
- Use a managed database service and production-grade backup strategy.
- Configure secure Secret management and encryption.
- Add automated image promotion and Kubernetes deployment stages to Jenkins.
- Implement monitoring, centralized logging, and alerting.
- Add appropriate network policies and production ingress/TLS configuration.

## Project Status

The application has been containerized, built through Jenkins CI, and deployed to GKE using Kubernetes manifests. Container images are stored in Google Artifact Registry.

The Jenkins pipeline currently performs CI validation and Docker image builds. Kubernetes deployment is a separate manual step.

## Author

**Abhishek Kumar**

Cloud Infrastructure | Azure | Citrix | AVD | Docker | Kubernetes | Jenkins | GCP

GitHub: https://github.com/abhishekjh23
