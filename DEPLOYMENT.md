# Production deployment

This repository is an npm workspace monorepo. Deploy the existing Vite frontend to Netlify and the existing Express API to Render. The API continues to use the existing MongoDB Atlas cluster and database; the application does not need a new database or any data migration for deployment.

## 1. Netlify frontend

1. In Netlify, add a new site from the GitHub repository `krisnakumar-star/ammas-foods-and-pickles` and select the branch to deploy.
2. Keep the base directory at the repository root (`.`). The root `netlify.toml` sets the workspace build command and output path.
3. Use these build settings (or leave the settings managed by `netlify.toml`):

   - Base directory: `.` (repository root)
   - Build command: `npm run build:web`
   - Publish directory: `apps/web/dist`
   - Package directory: leave unset

   Netlify installs the npm workspace dependencies from the root `package-lock.json`. The Vite build copies images, videos, `robots.txt` and `sitemap.xml` from `apps/web/public` into the publish directory. The Netlify redirect sends browser-history routes to `index.html`.
4. In Site configuration → Environment variables, set `VITE_API_BASE_URL` to the actual Render service URL followed by `/api`, for example `https://<your-render-service>.onrender.com/api`. Obtain the service URL from Render after creating the backend; do not use the placeholder literally. This is a public API base URL, not a secret. Trigger a new frontend deploy after changing it because Vite embeds `VITE_*` values at build time.
5. Under Domain management, add `ammasfoodsandpickles.com` and `www.ammasfoodsandpickles.com`. Follow Netlify's DNS instructions at your registrar, choose the primary domain, and enable Netlify HTTPS after DNS verification. Wait for the certificate to become active before testing HTTPS.

## 2. Render API

Create a **Web Service** from the same GitHub repository and branch. Configure:

- Root directory: `.` (repository root; required for npm workspaces)
- Runtime: Node
- Node version: 22.12.0 or newer (the root package declares `>=22.12.0`; set `NODE_VERSION` to a supported 22.x release if the service does not select it automatically)
- Build command: `npm ci && npm run build:api`
- Start command: `npm start --workspace=ammas-foods-api`
- Health check path: `/api/health`

The workspace build compiles TypeScript into `apps/api/dist`; the start command runs the compiled `dist/server.js`. The API binds to `0.0.0.0` and uses Render's `PORT`. It waits for MongoDB before listening and closes the HTTP listener and database connection on `SIGTERM`/`SIGINT`.

Set these environment variables in Render's service settings (never commit their values):

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | Yes | Set to `production`. |
| `MONGODB_URI` | Yes | Connection URI for the existing Atlas cluster and database. URL-encode special characters in the database username/password. |
| `ACCESS_TOKEN_SECRET` | Yes | Long, random secret for access tokens. |
| `REFRESH_TOKEN_SECRET` | Yes | A different long, random secret for refresh tokens. |
| `CLIENT_URL` | Yes | Canonical frontend origin, `https://ammasfoodsandpickles.com`; password-reset links use this value. |
| `CORS_ORIGINS` | Yes | Comma-separated allowed origins, with no paths: `https://ammasfoodsandpickles.com,https://www.ammasfoodsandpickles.com,https://<your-netlify-site>.netlify.app`. Add any Netlify deploy-preview origin you intend to use. |
| `MAILJET_API_KEY` | For password reset email | Mailjet API key. |
| `MAILJET_SECRET_KEY` | For password reset email | Mailjet secret key. |
| `MAILJET_FROM_EMAIL` | For password reset email | Sender address verified with Mailjet. |
| `MAILJET_FROM_NAME` | Optional | Sender display name. |
| `PORT` | No | Provided by Render. The local fallback is 5001. |

`ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE` and `ADMIN_PASSWORD` are read only by the one-off `create-admin` script. Do not leave these set on the running production service. If an administrator must be created, use a secure one-off environment/command process and remove the temporary variables immediately afterward. OTP lifetime and attempt limits, password-reset lifetime, and token lifetimes are constants in the current code; they are not environment variables.

## 3. MongoDB Atlas access

Keep the current Atlas cluster, database, collections and documents. In Atlas, create/use a database user with only the privileges needed for this application, and set the existing cluster's connection URI as Render's `MONGODB_URI`. Do not run seed or reset scripts against production as part of deployment. The API's existing startup initializer may insert its default special-food records only when they are absent.

In Atlas **Network Access**, add the outbound IP ranges shown on the Render service's Connect → Outbound panel. Render traffic uses service/region outbound ranges; they are not necessarily one stable IP. For tighter isolation, use Render dedicated outbound IPs where available and allowlist those in Atlas. If using shared Render ranges, allowlist only the ranges for the selected Render region. Avoid `0.0.0.0/0` as a permanent rule; if it is temporarily unavoidable during setup, restrict the database user, use a strong unique password, and replace the broad rule with the service's outbound ranges as soon as practical. See [Render's Atlas connection guide](https://render.com/docs/connect-to-mongodb-atlas) and [outbound IP documentation](https://render.com/docs/outbound-ip-addresses).

## 4. CORS, cookies and authentication

The API permits the two production custom-domain origins and the comma-separated origins in `CORS_ORIGINS`; it also includes `CLIENT_URL`. Localhost origins are added only when `NODE_ENV` is not `production`. Set the exact Netlify hostname(s), including `https://` and excluding paths/trailing route segments. Update `CORS_ORIGINS` in Render and redeploy when the Netlify site URL changes. Keep the existing frontend credential behavior enabled; refresh tokens use cookies, and the API allows credentialed requests.

## 5. Upload storage and privacy

Payment screenshots are stored as binary data inside MongoDB order documents. The API accepts JPG, PNG and WEBP, verifies the file signature and caps each decoded image at 2 MB. Submission is restricted to the authenticated customer who owns the order. Screenshot retrieval is an admin-only endpoint and is not mounted as a public static file route. This keeps payment evidence private and means it does not depend on Render's ephemeral filesystem. Monitor Atlas storage and backups as order evidence accumulates. No external upload service or migration is introduced here. Product imagery and video are static files shipped with the frontend build.

## 6. Verify the deployment

1. Confirm Render reports the service healthy at `/api/health` and that logs show a successful connection to the existing Atlas database.
2. Open `https://ammasfoodsandpickles.com`, then directly load and refresh `/products`, `/about`, `/login` and `/admin/orders`. These routes should resolve through the SPA fallback; protected views still require authentication.
3. Confirm public product data loads from the Render API and browser developer tools show requests to the configured Render URL, with no CORS errors.
4. Exercise registration/login, refresh-token behavior, password reset (if Mailjet is configured), and an order flow in a controlled way. Do not upload real customer payment documents for a deployment smoke test.
5. Verify `robots.txt`, `sitemap.xml`, page titles/canonical metadata, and representative product images/videos load over HTTPS.
6. Confirm customer screenshot uploads can only be submitted for that customer's order and that screenshot retrieval requires an authenticated admin account.

## Troubleshooting

- **Netlify route returns 404 on refresh:** confirm the root `netlify.toml` redirect is included and `apps/web/dist` is the publish directory.
- **API requests target localhost or the wrong API:** set `VITE_API_BASE_URL` in Netlify to the Render URL ending in `/api`, then rebuild/redeploy the frontend.
- **CORS errors:** check the browser's exact `Origin` against `CORS_ORIGINS` and `CLIENT_URL`; entries are origins only (scheme + hostname + optional port). Redeploy the API after changes.
- **Render health check fails or API does not start:** inspect deploy logs, confirm the root directory is `.`, build command is `npm ci && npm run build:api`, start command is `npm start --workspace=ammas-foods-api`, and `MONGODB_URI` is present and reachable.
- **Atlas connection timeout:** verify Atlas Network Access includes the Render service's current outbound ranges/region and that credentials and URI escaping are correct.
- **Login/refresh fails across domains:** ensure the site uses HTTPS, the frontend base URL points to the correct API, requests retain credentials, and CORS allows the exact frontend origin.
- **Password reset email fails:** verify all four Mailjet variables and that the sender is verified in Mailjet; inspect Render logs without exposing credentials.
- **Screenshot upload fails:** confirm the image is JPG/PNG/WEBP and at most 2 MB, and check API request/Atlas document size errors. Screenshot access should remain through the protected admin endpoint, never a public static URL.

## Repository configuration files

- `netlify.toml` — monorepo build, publish directory and SPA route fallback.
- `apps/web/.env.example` — frontend API base URL placeholder.
- `apps/api/.env.example` — backend variable names with safe placeholders.
- `.gitignore` — ignores local environment files, generated output and dependencies while allowing `.env.example` templates.
