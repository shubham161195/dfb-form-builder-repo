/**
 * Updates server.ts mtime so nodemon restarts after Prisma client regeneration.
 */
const fs = require('node:fs');
const path = require('node:path');

const serverPath = path.join(__dirname, '..', '..', '..', '..', 'server.ts');
const now = new Date();
fs.utimesSync(serverPath, now, now);
console.log('Prisma client regenerated — reloading app');
