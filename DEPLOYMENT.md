# Deployment Guide

## Quick Start (Development)

### 1. Install Dependencies

**Backend:**
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
brew install tesseract redis
brew services start redis
```

**Frontend:**
```bash
cd frontend
npm install
```

### 2. Run Application

**Terminal 1 - Backend:**
```bash
cd backend
source venv/bin/activate
python run.py
```

**Terminal 2 - Celery Worker:**
```bash
cd backend
source venv/bin/activate
celery -A celery_worker.celery worker --loglevel=info
```

**Terminal 3 - Frontend:**
```bash
cd frontend
npm start
```

Access: http://localhost:3000

## Production Deployment

### Backend (AWS EC2 / DigitalOcean)

```bash
# Install dependencies
sudo apt-get update
sudo apt-get install python3-pip redis-server tesseract-ocr

# Setup application
cd backend
pip install -r requirements.txt

# Run with Gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 run:app

# Run Celery worker
celery -A celery_worker.celery worker --loglevel=info -c 4
```

### Frontend (Vercel / Netlify)

```bash
cd frontend
npm run build
# Deploy build/ folder
```

### Environment Variables

**Backend (.env):**
- FLASK_ENV=production
- SECRET_KEY=<generate-strong-key>
- REDIS_URL=redis://localhost:6379/0

**Frontend (.env):**
- REACT_APP_API_URL=https://your-api-domain.com/api

## Monitoring

- Use PM2 for process management
- Setup Nginx as reverse proxy
- Enable SSL with Let's Encrypt
- Monitor logs with CloudWatch/Datadog
