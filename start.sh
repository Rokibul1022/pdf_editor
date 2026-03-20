#!/bin/bash

# PDF Editor Startup Script
echo "🚀 Starting PDF Editor Application..."

# Check if Redis is running
if ! pgrep -x "redis-server" > /dev/null; then
    echo "⚠️  Redis is not running. Starting Redis..."
    if command -v brew &> /dev/null; then
        brew services start redis
    elif command -v systemctl &> /dev/null; then
        sudo systemctl start redis
    else
        echo "❌ Please start Redis manually"
        exit 1
    fi
fi

# Function to check if port is in use
check_port() {
    if lsof -Pi :$1 -sTCP:LISTEN -t >/dev/null ; then
        echo "⚠️  Port $1 is already in use"
        return 1
    else
        return 0
    fi
}

# Check required ports
if ! check_port 5001; then
    echo "❌ Backend port 5001 is in use. Please stop the service or change the port."
    exit 1
fi

if ! check_port 3000; then
    echo "⚠️  Frontend port 3000 is in use. React will try to use another port."
fi

# Start backend
echo "🔧 Starting Backend Server..."
cd backend

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "📦 Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Install dependencies if requirements.txt is newer than last install
if [ requirements.txt -nt venv/pyvenv.cfg ] || [ ! -f venv/pyvenv.cfg ]; then
    echo "📦 Installing Python dependencies..."
    pip install -r requirements.txt
fi

# Start Flask app in background
echo "🌐 Starting Flask server on port 5001..."
python run.py &
BACKEND_PID=$!

# Start Celery worker in background
echo "⚙️  Starting Celery worker..."
celery -A celery_worker.celery worker --loglevel=info &
CELERY_PID=$!

# Wait for backend to start
echo "⏳ Waiting for backend to start..."
sleep 5

# Check if backend is running
if curl -s http://localhost:5001/api/main/health > /dev/null; then
    echo "✅ Backend is running on http://localhost:5001"
else
    echo "❌ Backend failed to start"
    kill $BACKEND_PID $CELERY_PID 2>/dev/null
    exit 1
fi

# Start frontend
echo "🎨 Starting Frontend..."
cd ../frontend

# Install dependencies if package.json is newer than node_modules
if [ package.json -nt node_modules ] || [ ! -d node_modules ]; then
    echo "📦 Installing Node.js dependencies..."
    npm install
fi

# Start React app
echo "🌐 Starting React development server..."
npm start &
FRONTEND_PID=$!

# Function to cleanup on exit
cleanup() {
    echo "🛑 Shutting down services..."
    kill $BACKEND_PID $CELERY_PID $FRONTEND_PID 2>/dev/null
    echo "✅ All services stopped"
    exit 0
}

# Set trap to cleanup on script exit
trap cleanup SIGINT SIGTERM

echo ""
echo "🎉 PDF Editor is starting up!"
echo "📱 Frontend: http://localhost:3000"
echo "🔧 Backend:  http://localhost:5001"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""

# Wait for all background processes
wait