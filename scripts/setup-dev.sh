#!/bin/bash

# Road Safety - Local Development Setup Script
# This script sets up a local SQLite database for development

echo "🚀 Setting up Road Safety for local development..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
  echo "❌ Node.js is not installed. Please install Node.js first."
  exit 1
fi

echo "✅ Node.js found"

# Install dependencies
echo "📦 Installing dependencies..."
pnpm install

# Run database migrations
echo "🗄️  Setting up database..."
cd lib/db
pnpm run migrate:latest

echo ""
echo "✅ Setup complete!"
echo ""
echo "🎯 Next steps:"
echo "  1. Start the dev server: pnpm dev"
echo "  2. Open http://localhost:5173 in your browser"
echo ""
echo "📝 Environment variables configured in:"
echo "  - .env.local (root)"
echo "  - artifacts/api-server/.env.local"
echo "  - artifacts/web/.env.local"
echo ""
