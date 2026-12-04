#!/bin/sh
set -e

echo "Waiting for database to be ready..."

until node -e "
  const { PrismaClient } = require('@prisma/client');
  const db = new PrismaClient();
  db.\$connect().then(() => {
    console.log('DB ready');
    return db.\$disconnect();
  }).then(() => process.exit(0)).catch(() => process.exit(1));
" 2>/dev/null; do
  sleep 2
done

echo "Applying database migrations..."
./node_modules/.bin/prisma migrate deploy

echo "Starting backend server..."
exec node dist/index.js
