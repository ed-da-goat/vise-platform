#!/bin/bash

echo "=== Stopping VISE Platform ==="

# Stop backend
if [ -f /tmp/vise-backend.pid ]; then
    PID=$(cat /tmp/vise-backend.pid)
    if kill -0 "$PID" 2>/dev/null; then
        echo "  Stopping backend (PID $PID)..."
        kill "$PID" 2>/dev/null
        sleep 1
        kill -0 "$PID" 2>/dev/null && kill -9 "$PID" 2>/dev/null
    fi
    rm -f /tmp/vise-backend.pid
else
    # Fallback: kill by port
    lsof -ti:8000 | xargs kill -9 2>/dev/null
fi
echo "  Backend: stopped"

# Stop frontend
if [ -f /tmp/vise-frontend.pid ]; then
    PID=$(cat /tmp/vise-frontend.pid)
    if kill -0 "$PID" 2>/dev/null; then
        echo "  Stopping frontend (PID $PID)..."
        kill "$PID" 2>/dev/null
        sleep 1
        kill -0 "$PID" 2>/dev/null && kill -9 "$PID" 2>/dev/null
    fi
    rm -f /tmp/vise-frontend.pid
else
    # Fallback: kill by port
    lsof -ti:3000 | xargs kill -9 2>/dev/null
fi
echo "  Frontend: stopped"

# Clean up log files
rm -f /tmp/vise-backend.log /tmp/vise-frontend.log

echo "=== VISE Platform Stopped ==="
