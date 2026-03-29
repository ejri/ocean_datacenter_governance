# Oceanic Data Center Governance Platform

This repository is organized with separate frontend and backend services and a root Compose file.

## Structure

```text
backend/            # FastAPI service for chat and API endpoints
frontend/           # React + Vite client application
docker-compose.yml  # Local multi-service orchestration
README.md           # Project documentation
```

Backend layout:

```text
backend/src/
	routers/
	services/
	utils/
	main.py
```

## Run With Compose

1. Copy backend environment file:

```bash
cp backend/.env.example backend/.env
```

2. Set your Anthropic key in backend/.env.

3. Start services from repository root:

```bash
docker compose up --build
```

4. Open apps:

- Frontend: http://localhost:3000
- Backend health: http://localhost:8000/health/

## Frontend Only (without Compose)

```bash
cd frontend
npm install
npm run dev
```

The frontend sends chat requests to /api/chat/ and expects the backend service to be available.

## Backend Only (without Compose)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```
