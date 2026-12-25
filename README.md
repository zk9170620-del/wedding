# Luxury Wedding Invitation

## Setup (Windows PowerShell)
1. Install Node.js LTS (20 or newer).
2. `cd luxury-wedding-website`
3. `npm install`
4. `Copy-Item .env.example .env` then `notepad .env` and fill in SESSION_SECRET and admin details.
5. `npm run init-db`
6. `npm run dev` and open http://localhost:3000

## Database backup
Stop the server, then: `Copy-Item database\wedding.db* <backup-folder>`

## Deployment
See DEPLOYMENT.md. Tests: `npm test`. Backup: `npm run backup`.
