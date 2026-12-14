# ExpenseTracker

Minimal, enterprise-style personal expense and income tracker built with plain HTML5, CSS3, and Vanilla JavaScript, containerized with Nginx Alpine and deployed to Kubernetes with 3 replicas.

- **Docker Hub Image:** https://hub.docker.com/r/usfmahh/expense-tracker
- **GitHub Repository:** https://github.com/ussufmahh/ExpanseTracker

## Scope & Architecture

ExpenseTracker is a **frontend-only** static web application:

- No backend server, Node.js, or database to deploy.
- No frameworks, bundlers, or external API dependencies.
- Tracks income, expenses, and live balance locally in browser `localStorage`.

## Project Structure

```text
.
├── public/
│   ├── index.html
│   ├── style.css
│   └── script.js
├── k8s/
│   └── deployment.yaml
├── Dockerfile
├── .dockerignore
└── README.md
```

## Features

- Live summary cards for **Total Balance**, **Total Income**, and **Total Expenses**.
- Add income or expense entries with category tags and validation.
- Filter transactions (`All`, `Income`, `Expense`), delete individual items, or clear all with confirmation.
- Persistent storage via `localStorage` with corruption recovery.
- Responsive layout across desktop, tablet, and mobile viewports.

## Run with Docker

Build the Nginx Alpine image:

```bash
docker build -t expense-tracker .
```

Run the container locally:

```bash
docker run -d --name expense-tracker -p 8080:80 expense-tracker
```

Push to Docker Hub:

```bash
docker login
docker tag expense-tracker usfmahh/expense-tracker:latest
docker push usfmahh/expense-tracker:latest
```

Open in your browser:

```text
http://localhost:8080
```

Stop and remove the container when finished:

```bash
docker rm -f expense-tracker
```

## Deploy on Kubernetes (3 Replicas)

Start a local Kubernetes cluster with Minikube:

```bash
minikube start --driver=docker
```

Apply the Deployment (3 replicas) and NodePort Service:

```bash
kubectl apply -f k8s/deployment.yaml
```

Verify the Deployment, 3 running Pods, and Service:

```bash
kubectl rollout status deployment/expense-tracker-deployment
kubectl get deployments,pods,svc -o wide
```

Access the application locally:

```bash
kubectl port-forward service/expense-tracker-service 8080:80
```

Then open `http://localhost:8080` in your browser.

To clean up the Kubernetes resources:

```bash
kubectl delete -f k8s/deployment.yaml
```
