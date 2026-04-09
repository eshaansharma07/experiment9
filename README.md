# Experiment 9 Deployment Pipeline

Production-ready MERN starter with:

- React frontend built with Vite
- Node.js + Express backend
- MongoDB database
- Docker for local development and production images
- GitHub Actions CI/CD
- Vercel deployment support for the frontend
- AWS EC2 deployment guidance
- AWS Application Load Balancer routing for `/` and `/api/*`

## Folder Structure

```text
.
├── .github/
│   └── workflows/
│       └── deploy.yml
├── backend/
│   ├── src/
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
├── deploy/
│   ├── ec2/
│   │   ├── deploy-backend.sh
│   │   ├── deploy-frontend.sh
│   │   └── install-docker-ubuntu.sh
│   └── production/
│       ├── backend.env.example
│       └── frontend.env.example
├── frontend/
│   ├── nginx/
│   │   └── default.conf
│   ├── src/
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env.example
├── .gitignore
└── docker-compose.yml
```

## What I Need From You

To deploy this without placeholders, provide:

1. Your GitHub repository access and confirm the default branch is `main`
2. Your Docker Hub image namespace
   Example: `eshaansharma07/experiment9-frontend` and `eshaansharma07/experiment9-backend`
3. Your production MongoDB connection string
   Example: MongoDB Atlas URI or self-hosted URI
4. Your EC2 public DNS or IP
5. Your EC2 SSH username
   Usually `ubuntu`
6. Your EC2 private key to store in GitHub secret `EC2_SSH_KEY`
7. Your domain name
   Example: `example.com`
8. Your ACM certificate ARN for HTTPS on the ALB
9. Your AWS region
   Example: `ap-south-1`
10. Your VPC and subnet choices for ALB + EC2

Your repo link noted: [experiment9](https://github.com/eshaansharma07/experiment9)

## Local Development Setup

1. Copy the environment templates:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

2. Update the values in the copied `.env` files.

3. Start the stack:

```bash
docker compose up --build
```

4. Open:

- Frontend: `http://localhost:3000`
- Backend health: `http://localhost:5000/api/health`

## Environment Variables

### Root `.env`

Used by Docker Compose for local development:

```env
COMPOSE_PROJECT_NAME=experiment9
MONGO_ROOT_USERNAME=admin
MONGO_ROOT_PASSWORD=change-me
MONGO_DATABASE=experiment9
BACKEND_PORT=5000
FRONTEND_PORT=5173
FRONTEND_PUBLIC_PORT=3000
```

### Backend `.env`

See `backend/.env.example`.

Important values:

- `NODE_ENV`
- `PORT`
- `MONGODB_URI`
- `CLIENT_URL`
- `LOG_LEVEL`

### Frontend `.env`

See `frontend/.env.example`.

Important values:

- `VITE_API_BASE_URL`
- `VITE_APP_NAME`

## Docker Images

### Frontend

- Multi-stage build
- Builds React assets with Node.js
- Serves production files with Nginx
- SPA routing supported with `try_files`

### Backend

- Node.js 20 Alpine
- Non-root runtime user
- Production dependency install
- Express API with health checks and MongoDB connection handling

## GitHub Actions Deployment Workflow

Workflow file: `.github/workflows/deploy.yml`

It does the following on every push to `main`:

1. Checks out the code
2. Builds the frontend Docker image
3. Builds the backend Docker image
4. Logs in to Docker Hub
5. Pushes both images with `latest` and commit SHA tags
6. Connects to EC2 over SSH
7. Pulls the latest images on the server
8. Recreates frontend and backend containers

## Vercel Deployment

Vercel is the right fit here for the React frontend. For this project shape, the recommended setup is:

- Deploy `frontend/` to Vercel
- Keep the Express backend on EC2 behind the ALB
- Point the frontend at the backend using `VITE_API_BASE_URL`

Why this split:

- Vercel is excellent for static React/Vite frontends
- Long-running Express servers are better on EC2 than on Vercel serverless functions
- You keep the AWS ALB routing for production API traffic while getting fast frontend deployment previews on Vercel

### Vercel Project Settings

When importing the GitHub repo into Vercel, use:

- Framework preset: `Vite`
- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist`

### Vercel Environment Variable

Add this in Vercel project settings:

- `VITE_API_BASE_URL=https://your-api-domain.com/api`

If you use the ALB as the public entry point for the backend, this will usually be:

```env
VITE_API_BASE_URL=https://api.your-domain.com/api
```

Or if your ALB/domain serves both frontend and backend by path:

```env
VITE_API_BASE_URL=https://your-domain.com/api
```

### Vercel Deployment Flow

1. Push code to GitHub
2. Import the repo into Vercel
3. Set Root Directory to `frontend`
4. Add `VITE_API_BASE_URL`
5. Deploy

This project includes [frontend/vercel.json](/Users/eshaansharma/Downloads/EXPERIMENT%209/frontend/vercel.json) so SPA routes resolve correctly on Vercel.

## GitHub Secrets Required

Add these secrets in your GitHub repository settings:

- `DOCKER_USERNAME`
- `DOCKER_PASSWORD`
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `AWS_REGION`
- `EC2_HOST`
- `EC2_USERNAME`
- `EC2_SSH_KEY`
- `MONGODB_URI`
- `CLIENT_URL`
- `VITE_API_BASE_URL`

Optional but recommended:

- `FRONTEND_IMAGE_NAME`
- `BACKEND_IMAGE_NAME`

If you do not set the optional image names, the workflow defaults to:

- `${DOCKER_USERNAME}/experiment9-frontend`
- `${DOCKER_USERNAME}/experiment9-backend`

## AWS Setup Explained

### 1. EC2 Instances

Recommended minimum:

- Ubuntu 22.04 LTS
- `t3.small` or better
- 20 GB storage
- One EC2 instance is enough to start

Install Docker with:

```bash
bash deploy/ec2/install-docker-ubuntu.sh
```

### 2. Security Groups

#### ALB Security Group

Allow inbound:

- `80` from `0.0.0.0/0`
- `443` from `0.0.0.0/0`

Allow outbound:

- All traffic to EC2 security group

#### EC2 Security Group

Allow inbound:

- `22` from your IP only
- `80` from ALB security group
- `5000` from ALB security group if you attach backend directly to its own target group

Allow outbound:

- All traffic

### 3. Target Groups

Create two target groups:

1. `experiment9-frontend-tg`
   - Protocol: HTTP
   - Port: `80`
   - Health check path: `/`

2. `experiment9-backend-tg`
   - Protocol: HTTP
   - Port: `5000`
   - Health check path: `/api/health`

### 4. Application Load Balancer

Create one internet-facing ALB:

- Attach at least two public subnets
- Attach the ALB security group
- Add HTTP and HTTPS listeners

### 5. Listener Rules

Configure rules in this order:

1. If path is `/api/*`, forward to `experiment9-backend-tg`
2. Default rule `/`, forward to `experiment9-frontend-tg`

This ensures:

- `/` goes to the React app
- `/api/*` goes to Express

## Production Deployment Commands For EC2

### Install Docker on Ubuntu

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker $USER
newgrp docker
```

### Login To Docker Hub On EC2

```bash
docker login -u YOUR_DOCKER_USERNAME
```

### Pull Images

```bash
docker pull YOUR_DOCKER_USERNAME/experiment9-frontend:latest
docker pull YOUR_DOCKER_USERNAME/experiment9-backend:latest
```

### Create Docker Network

```bash
docker network create experiment9-network || true
```

### Run Backend

```bash
docker rm -f experiment9-backend || true
docker run -d \
  --name experiment9-backend \
  --restart unless-stopped \
  --network experiment9-network \
  -p 5000:5000 \
  --env-file /opt/experiment9/backend.env \
  YOUR_DOCKER_USERNAME/experiment9-backend:latest
```

### Run Frontend

```bash
docker rm -f experiment9-frontend || true
docker run -d \
  --name experiment9-frontend \
  --restart unless-stopped \
  --network experiment9-network \
  -p 80:80 \
  YOUR_DOCKER_USERNAME/experiment9-frontend:latest
```

## GitHub Actions To EC2 Deployment Flow

1. Push code to `main`
2. GitHub Actions builds both images
3. GitHub Actions pushes them to Docker Hub
4. GitHub Actions SSHes into EC2
5. EC2 pulls latest images
6. EC2 recreates the containers
7. ALB forwards requests by path

## EC2 Server File Preparation

On the EC2 instance:

```bash
sudo mkdir -p /opt/experiment9
sudo chown -R $USER:$USER /opt/experiment9
```

Create backend environment file:

```bash
cp deploy/production/backend.env.example /opt/experiment9/backend.env
```

Set real values in `/opt/experiment9/backend.env`:

```env
NODE_ENV=production
PORT=5000
MONGODB_URI=your-production-mongodb-uri
CLIENT_URL=https://your-domain.com
LOG_LEVEL=info
```

## Production Readiness Notes

This starter already includes:

- `helmet` for security headers
- `compression` for API responses
- `morgan` logging
- MongoDB connection retry-safe startup
- Health check endpoint for ALB
- Non-root production backend container
- Multi-stage frontend Docker build
- Nginx SPA routing

Recommended next production upgrades:

1. Add HTTPS listener with ACM certificate
2. Move MongoDB to MongoDB Atlas or AWS DocumentDB
3. Add CloudWatch log shipping
4. Add autoscaling for EC2 if traffic grows
5. Add a WAF in front of the ALB for public workloads

## Direct Deployment Checklist

1. Push this code to your GitHub repo
2. Add all GitHub secrets
3. Build your EC2 instance
4. Install Docker on EC2
5. Create ALB, target groups, and listener rules
6. Add `/opt/experiment9/backend.env` on the EC2 instance
7. Push to `main`
8. Confirm the GitHub Action succeeds
9. Confirm ALB health checks pass
10. Import `frontend/` into Vercel and set `VITE_API_BASE_URL`

## Useful Commands

### Local

```bash
docker compose up --build
docker compose down
docker compose logs -f
```

### Remote EC2

```bash
docker ps
docker logs -f experiment9-frontend
docker logs -f experiment9-backend
docker image ls
```

## Notes About Your Existing Repository

This workspace was empty when the scaffold was generated, so this project is a complete deployment-ready starter template. If your GitHub repo already has app code that should be preserved, I can adapt this pipeline to that exact codebase next.

## Recommended Architecture With Vercel

If you want both AWS and Vercel involved, the cleanest production setup is:

1. Vercel serves the React frontend
2. EC2 runs the Express backend container
3. ALB routes backend traffic and health checks
4. MongoDB runs in Atlas or another managed environment

In that model, ALB path routing is still valid for AWS-hosted frontend deployments, but for Vercel the frontend will call the backend directly using `VITE_API_BASE_URL`.
