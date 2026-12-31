# EstateTrust

EstateTrust Real Estate is a React/Vite frontend with an Express/MongoDB API and a navy-and-champagne visual identity.

The app includes role-specific Customer, Seller, Sales Rep, Officer, and Admin workflows; State and Local Area property discovery for Lagos and Abuja; seller booking/inquiry activity with customer chat; and admin property status controls. Public registration is available for Customer, Seller, Sales Rep, and Officer accounts. Admin accounts must be provisioned by an existing administrator; choosing Admin on the sign-in form only signs in an existing Admin account.

This guide covers local setup, offline defense preparation, and deployment to Render and Vercel.

## Requirements

- Node.js 20.19 or newer (Node.js 22 LTS recommended) and npm
- MongoDB, either a local MongoDB server or a MongoDB Atlas database
- For cloud deployment: Render, Vercel, and MongoDB Atlas accounts

## Local setup

1. Install dependencies from the project root:

   ```powershell
   npm install --prefix server
   npm install --prefix client
   ```

2. Create local environment files:

   ```powershell
   Copy-Item server\.env.example server\.env
   Copy-Item client\.env.example client\.env
   ```

3. Configure email delivery in `server\.env` with a Gmail address and a Gmail app password in `EMAIL_USER` and `EMAIL_PASS`. Use an app password rather than your regular Gmail password. These settings are local secrets and must not be committed.

4. Ensure MongoDB is running locally. The provided server example uses `mongodb://127.0.0.1:27017/estatetrust`. If using Atlas instead, replace `MONGO_URI` in `server\.env` with your Atlas connection string.

5. Seed the database with demo data:

   ```powershell
   npm run seed --prefix server
   ```

   **Warning:** seeding deletes existing users, properties, reviews, and negotiations in the configured database before creating the demo data. Use a disposable database when reseeding.

6. Start both apps with one command:

   ```powershell
   .\start-local.bat
   ```

   You can also double-click `start-local.bat` in File Explorer. It opens separate backend and frontend terminal windows. Open <http://localhost:5173> when Vite is ready; the API runs on <http://localhost:5000>.

### Offline defense setup

For a defense without internet access, install Node.js and MongoDB and install both projects' npm dependencies ahead of time. Start the local MongoDB service, set `MONGO_URI=mongodb://127.0.0.1:27017/estatetrust` in `server\.env`, run the seed command, and verify the app before going offline. The project uses MongoDB; Atlas requires internet access and will not work offline.

## Demo accounts

All seeded demo accounts use the password `Password123`. The Officer account also requires Officer ID `LAG-0041`.

| Role | Email | Password | Additional sign-in detail |
|---|---|---|---|
| Admin | `admin@estatetrust.ng` | `Password123` | |
| Officer | `officer@estatetrust.ng` | `Password123` | Officer ID: `LAG-0041` |
| Customer | `amaka@example.com` | `Password123` | |
| Seller | `adebayo@example.com` | `Password123` | |
| Sales Rep | `chioma@estatetrust.ng` | `Password123` | |

The seed also creates a second Seller (`ngozi@example.com`) and two additional Sales Reps (`ibrahim@estatetrust.ng` and `funke@estatetrust.ng`), all with the same demo password.

## Deploy the backend to Render

1. Push the project to a Git provider connected to Render.
2. In Render, create a **Web Service** for the repository and set **Root Directory** to `server`.
3. Set **Build Command** to `npm install` and **Start Command** to `npm start`.
4. Add these environment variables in the Render service settings:
   - `MONGO_URI`: your MongoDB Atlas connection string
   - `JWT_SECRET`: a unique, long random secret
   - `CLIENT_URL`: the Vercel production origin, for example `https://your-estatetrust.vercel.app`
   - `EMAIL_USER` and `EMAIL_PASS`: Gmail account and app password used to send verification codes
   - `NODE_ENV`: `production`
   Render sets `PORT` for the running service; the server uses that value automatically.
5. Deploy and confirm that the service root URL displays `EstateTrust API Running`.

If you also need Vercel preview deployments to call the API, add their exact origins to `CLIENT_URL`, separated by commas. Avoid broad wildcard origins when credentials are enabled.

Uploads are stored under `server/uploads`. Render's default filesystem is ephemeral, so uploaded files can disappear after a restart or redeploy. Use a Render persistent disk mounted for uploads or external object storage if uploaded documents must persist in production.

## Deploy the frontend to Vercel

1. Import the same repository into Vercel.
2. Set **Root Directory** to `client`.
3. Set the build command to `npm run build` and the output directory to `dist`.
4. Add the environment variable `VITE_API_URL` with the Render backend origin, such as `https://your-estatetrust-api.onrender.com` (do not append `/api`).
5. Deploy. The included `client/vercel.json` rewrites frontend routes to `index.html`, so refreshing a route continues to load the SPA.
6. Make sure the Vercel production origin is listed in the Render service's `CLIENT_URL`, then redeploy the backend if you changed that value.

Vite embeds `VITE_API_URL` into the frontend at build time. Set or update it in Vercel before deploying or redeploying.
