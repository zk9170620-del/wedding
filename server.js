require('dotenv').config({ quiet: true });
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');
const { SqliteStore } = require('./src/utils/helpers');

const secret = process.env.SESSION_SECRET;
if (!secret || secret.length < 32) {
  console.error('Set SESSION_SECRET (32+ characters) in .env');
  process.exit(1);
}
const production = process.env.NODE_ENV === 'production';

const app = express();
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'script-src': ["'self'", 'https://unpkg.com'],
      'style-src': ["'self'", 'https://fonts.googleapis.com'],
      'font-src': ["'self'", 'https://fonts.gstatic.com'],
      'upgrade-insecure-requests': process.env.NODE_ENV === 'production' ? [] : null
    }
  }
}));
app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public')));
for (const page of ['login', 'dashboard']) {
  app.get(`/admin/${page}`, (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin', `${page}.html`)));
}

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
if (production) app.set('trust proxy', 1);
app.use('/api/settings', require('./src/routes/settings.routes'));
app.use('/api/rsvp', require('./src/routes/rsvp.routes'));
app.use('/api/gallery', require('./src/routes/gallery.routes').publicRouter);
app.use('/api/admin', session({
  name: 'sid', secret, resave: false, saveUninitialized: false, store: new SqliteStore(),
  cookie: { httpOnly: true, sameSite: 'strict', secure: production, maxAge: 2 * 60 * 60 * 1000 }
}), require('./src/routes/admin.routes'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
app.use((err, req, res, next) => {
  const status = err.name === 'MulterError' ? 422 : err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong.' : err.message });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Running at http://localhost:${port}`));
