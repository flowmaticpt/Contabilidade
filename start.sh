#!/bin/bash
export PATH="$HOME/node20/bin:$PATH"
export DATABASE_URL="file:/Users/vascotorres/flowmatica-contabilidade/prisma/dev.db"
cd "$(dirname "$0")"
echo "A arrancar Flowmatica Contabilidade..."
echo "Abre http://localhost:3000 no browser"
npm run dev
