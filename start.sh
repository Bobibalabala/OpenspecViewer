#!/bin/bash
set -e

cd "$(dirname "$0")"

# Check Python
if ! command -v python3 &> /dev/null; then
    echo "ERROR: python3 is required but not found."
    exit 1
fi

# Check Node
if ! command -v npm &> /dev/null; then
    echo "ERROR: npm is required but not found."
    exit 1
fi

# Install Python dependencies
echo "Installing Python dependencies..."
pip3 install -r server/requirements.txt -q 2>/dev/null || pip3 install -r server/requirements.txt -q --break-system-packages

# Install Node dependencies
if [ ! -d "node_modules" ]; then
    echo "Installing Node dependencies..."
    npm install
fi

# Start backend
echo "Starting backend on http://localhost:8765 ..."
cd server && python3 main.py &
BACKEND_PID=$!
cd ..

# Wait for backend to be ready
sleep 2

# Start frontend
echo "Starting frontend on http://localhost:5173 ..."
npx vite --host &
FRONTEND_PID=$!

echo ""
echo "OpenSpec Viewer is running!"
echo "  Frontend: http://localhost:5173"
echo "  Backend:  http://localhost:8765"
echo "  API Docs: http://localhost:8765/docs"
echo ""
echo "Press Ctrl+C to stop all services."

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait
