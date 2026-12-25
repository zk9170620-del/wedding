# Deployment (Ubuntu 24.04 VPS)

## Hosting
Use a small VPS (for example DigitalOcean, Hetzner or Vultr). The database and photos are files on disk,
so avoid serverless hosts and free tiers that erase the disk on restart.

## 1. Domain
Buy a domain. At your DNS provider add an `A` record for `@` and one for `www`, both pointing to the server IP.

## 2. Upload from Windows PowerShell
    cd <folder that contains luxury-wedding-website>
    tar --exclude=node_modules --exclude=.env --exclude=backups -czf wedding.tar.gz luxury-wedding-website
    scp wedding.tar.gz root@SERVER_IP:/root/
    ssh root@SERVER_IP

## 3. Server setup (run on the server)
    apt update && apt upgrade -y
    apt install -y nginx certbot python3-certbot-nginx curl ufw build-essential python3
    curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
    apt install -y nodejs
    ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw --force enable
    adduser --system --group wedding
    mkdir -p /opt/wedding
    tar -xzf /root/wedding.tar.gz -C /opt/wedding --strip-components=1
    cd /opt/wedding && npm ci --omit=dev
    cp .env.example .env && nano .env

In `.env` set:

    NODE_ENV=production
    SITE_URL=https://YOUR_DOMAIN
    SESSION_SECRET=<new random value, not the one from your PC>
    ADMIN_USERNAME=<your choice>
    ADMIN_PASSWORD=<long unique password>

Then:

    npm run init-db
    sed -i '/^ADMIN_PASSWORD=/d' .env
    chown -R wedding:wedding /opt/wedding && chmod 600 .env

If you copied your local database, the old admin account is kept and `init-db` does not change its password.

## 4. Keep it running
Create `/etc/systemd/system/wedding.service`:

    [Unit]
    Description=Wedding website
    After=network.target

    [Service]
    User=wedding
    WorkingDirectory=/opt/wedding
    ExecStart=/usr/bin/node server.js
    Restart=always

    [Install]
    WantedBy=multi-user.target

Run: `systemctl enable --now wedding` and check with `systemctl status wedding`.

## 5. Nginx and HTTPS
Create `/etc/nginx/sites-available/wedding`:

    server {
        listen 80;
        server_name YOUR_DOMAIN www.YOUR_DOMAIN;
        client_max_body_size 6m;
        location / {
            proxy_pass http://127.0.0.1:3000;
            proxy_set_header Host $host;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }

Run:

    ln -s /etc/nginx/sites-available/wedding /etc/nginx/sites-enabled/
    nginx -t && systemctl reload nginx
    certbot --nginx -d YOUR_DOMAIN -d www.YOUR_DOMAIN --redirect
    certbot renew --dry-run

Admin login only works over HTTPS in production.

## 6. Backups
Manual: `cd /opt/wedding && sudo -u wedding npm run backup`

Daily at 2 am: run `crontab -u wedding -e` and add:

    0 2 * * * cd /opt/wedding && /usr/bin/npm run backup

Copy backups off the server (from your PC): `scp -r root@SERVER_IP:/opt/wedding/backups .`
Delete old backups from time to time.

Restore: stop the service, delete `database/wedding.db*`, copy the backup `wedding.db` into `database/`
and its `uploads` into `uploads/`, run `chown -R wedding:wedding /opt/wedding`, then start the service.

## Security checklist
- [ ] `NODE_ENV=production` and HTTPS works
- [ ] New SESSION_SECRET; `.env` is not in Git
- [ ] Long unique admin password
- [ ] SSH key login, password login disabled
- [ ] Port 3000 not open in the firewall
- [ ] `apt upgrade` and `npm audit` run regularly
- [ ] A backup has been restored once as a test
- [ ] Guest data is deleted when no longer needed

## Before sharing the link
- [ ] Set real details in Admin > Settings
- [ ] Replace placeholder images in `public/assets/images/`
- [ ] Edit the love story in `public/index.html` (not editable from admin)
- [ ] Send a test RSVP from a phone, then delete it
