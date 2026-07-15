# Hot Food Net Banking — Frontend

Vue 3 (Composition API) + Vite + Tailwind CSS SPA for the Hot Food Net Banking app.

See the [project root README](../README.md) for full setup, run, and deployment instructions — this app is built to static files and served by nginx on the host VM (see `../scripts/deploy.sh` and `../deploy/nginx/banking.conf`).

## Local dev

```bash
npm install
npm run dev      # Vite dev server; proxies /api to http://localhost:8080 (see vite.config.js)
npm run build    # production build to dist/
```
