#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "=== VISE Platform Startup ==="

# 1. Check PostgreSQL
echo "Checking PostgreSQL..."
if ! pg_isready -q 2>/dev/null; then
    echo "ERROR: PostgreSQL is not running. Start it with: brew services start postgresql@14"
    exit 1
fi
echo "  PostgreSQL: OK"

# 2. Check database exists
if ! psql -lqt | cut -d \| -f 1 | grep -qw vise_platform; then
    echo "  Creating database vise_platform..."
    createdb vise_platform
fi
echo "  Database: OK"

# 3. Backend setup
echo "Setting up backend..."
cd "$SCRIPT_DIR/backend"

if [ ! -d "venv" ]; then
    echo "  Creating virtual environment..."
    python3 -m venv venv
fi

source venv/bin/activate

# Install dependencies if needed
pip install -q -r requirements.txt 2>/dev/null

# Run migrations
echo "  Running migrations..."
alembic upgrade head 2>/dev/null || echo "  Warning: Migration may have already been applied"

# Seed if empty
USERS_COUNT=$(psql -d vise_platform -t -c "SELECT COUNT(*) FROM users;" 2>/dev/null | tr -d ' ')
if [ "$USERS_COUNT" = "0" ] || [ -z "$USERS_COUNT" ]; then
    echo "  Seeding database..."
    python seed.py
fi
echo "  Database seeded: OK"

# Start backend
echo "  Starting backend (port 8000)..."
uvicorn main:app --host 0.0.0.0 --port 8000 --reload > /tmp/vise-backend.log 2>&1 &
echo $! > /tmp/vise-backend.pid
echo "  Backend PID: $(cat /tmp/vise-backend.pid)"

# 4. Frontend setup
echo "Setting up frontend..."
cd "$SCRIPT_DIR/frontend"

if [ ! -d "node_modules" ]; then
    echo "  Installing dependencies..."
    npm install
fi

echo "  Starting frontend (port 3000)..."
npm run dev > /tmp/vise-frontend.log 2>&1 &
echo $! > /tmp/vise-frontend.pid
echo "  Frontend PID: $(cat /tmp/vise-frontend.pid)"

# 5. Wait and verify
sleep 3
echo ""
echo "=== VISE Platform Running ==="
echo "  Frontend: http://localhost:3000"
echo "  Backend:  http://localhost:8000"
echo "  API Docs: http://localhost:8000/docs"
echo ""
echo "  Stop with: ./stop.sh"
