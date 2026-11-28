# GitHub Pages portfolio

This is a static portfolio website hosted by GitHub Pages. It loads published project data from a read-only Google Apps Script endpoint; project submissions and storage remain in Google Forms, Sheets, and Drive.

## Deploy

1. Before using `apps-script/Code.gs`, replace the sample contact and team email addresses in its configuration with your own. They are placeholders in this public repository.
2. In Apps Script, add the configured backend code. If the project already contains the portfolio setup and submission handlers, keep those functions and update only `doGet` to the API version.
3. Deploy it as a web app that executes as you and is accessible to anyone.
4. Copy the deployed URL ending in `/exec`.
5. Build the frontend from the repository root:

   ```powershell
   $env:PORTFOLIO_API_URL = 'https://script.google.com/macros/s/DEPLOYMENT_ID/exec'
   npm run build:github-pages
   ```

6. Commit and push the generated `index.html` to this repository. GitHub Pages publishes from the repository root.

The endpoint exposes only projects that Apps Script has marked as published. Do not add team emails, form URLs, spreadsheet IDs, or write actions to `getPortfolioData()`.
