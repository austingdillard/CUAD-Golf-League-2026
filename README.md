# Clemson Athletics Golf League Web App

Open `index.html` in a browser to use the league dashboard.

The app starts from the 2026 CUAD workbook and then saves edits in the browser. Use the Data screen to download or load a backup, or export an Excel-compatible `.xls` file.

## Access and score review

This local version simulates Clemson/Duo sign-in:

- Any `@clemson.edu` address can sign in.
- Admins default to `agdilla@clemson.edu`, `wcotton@clemson.edu`, and `rrkeys@clemson.edu`.
- Admins can add outside invite emails and map player emails in the Roster screen.
- Players can submit only for the roster player matched to their signed-in email.
- Player submissions stay pending until an admin approves or rejects them from Audit.
- Approved scores update standings and the next-week handicap calculation.

Production Clemson/Duo SSO will need a hosted backend and Clemson-supported SSO integration, most likely OIDC or SAML with Duo enforced by Clemson. The local demo keeps the same roles and workflow so the app behavior can be tested before that integration.

## Refresh from the workbook

Run the extractor after updating the Excel file:

```powershell
& 'C:\Users\agdilla\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe' 'tools\extract_workbook.py'
```

This rewrites `data/league-data.js` with the workbook roster, scoring rounds, points rules, and tee-time schedule.

## Deploy to Vercel

This project is configured for Vercel as a static site.

1. Push this folder to a GitHub repository.
2. In Vercel, create a new project from that repository.
3. Use the project root as the Root Directory.
4. Use the settings already in `vercel.json`:
   - Build Command: `npm run build`
   - Output Directory: `public`
5. Deploy.

For a local production-preview build:

```powershell
npm run build
```

The build copies only the public browser app files into `public/`.

Current limitation: the deployed static app stores edits in each user's browser. A true league production site with shared scores, Clemson/Duo SSO, and central audit history will need a backend database and Clemson-supported SSO integration.
