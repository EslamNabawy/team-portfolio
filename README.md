# GitHub Pages portfolio

This directory holds the static frontend for GitHub Pages and an Apps Script backend copy.

## Deploy

1. In Apps Script, replace the existing `Code.gs` with `apps-script/Code.gs`.
2. Deploy it as a web app that executes as you and is accessible to anyone.
3. Copy the deployed URL ending in `/exec`.
4. Build the frontend from the repository root:

   ```powershell
   $env:PORTFOLIO_API_URL = 'https://script.google.com/macros/s/DEPLOYMENT_ID/exec'
   npm run build:github-pages
   ```

5. Upload the generated contents of this folder to a GitHub repository. In GitHub Pages, publish from the `github-pages` folder or make this folder the repository root.

The endpoint exposes only projects that Apps Script has marked as published. Do not add team emails, form URLs, spreadsheet IDs, or write actions to `getPortfolioData()`.
