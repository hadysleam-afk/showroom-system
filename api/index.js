'use strict';
// Vercel entry: the Express API also serves the two built frontends, so the
// URLs stay the same as the Render deployment (/ for the showroom, /admin, /api/*).
const path = require('node:path');
const root = path.join(__dirname, '..');
process.env.PUBLIC_DIR = process.env.PUBLIC_DIR || path.join(root, 'apps', 'web', 'dist');
process.env.ADMIN_DIR = process.env.ADMIN_DIR || path.join(root, 'apps', 'admin', 'dist');
process.env.UPLOAD_DIR = process.env.UPLOAD_DIR || '/tmp/uploads';

const { createApp } = require('../apps/api/dist/src/app');
module.exports = createApp();
