import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = dirname(fileURLToPath(import.meta.url));
const root = resolve(directory, '..');
const apiUrl = process.env.PORTFOLIO_API_URL || 'PASTE_YOUR_APPS_SCRIPT_EXEC_URL_HERE';

const appsScriptLoader = `function loadPortfolioData() {
        if (PORTFOLIO_API_URL === 'PASTE_YOUR_APPS_SCRIPT_EXEC_URL_HERE') {
          showPageError('Portfolio API endpoint has not been configured.');
          return;
        }

        const callbackName = '__portfolioDataLoaded';
        const scriptId = 'portfolio-api-script';
        const existingScript = document.getElementById(scriptId);
        if (existingScript) existingScript.remove();

        function cleanUp() {
          delete window[callbackName];
          document.getElementById(scriptId)?.remove();
        }

        window[callbackName] = function (data) {
          cleanUp();
          renderPortfolio(data);
        };

        const script = document.createElement('script');
        script.id = scriptId;
        script.async = true;
        script.onerror = function () {
          cleanUp();
          showPageError('Unable to load portfolio projects. Please try again later.');
        };
        script.src = PORTFOLIO_API_URL + (PORTFOLIO_API_URL.includes('?') ? '&' : '?')
          + 'callback=' + encodeURIComponent(callbackName);
        document.head.appendChild(script);
      }`;

const apiDoGet = `function doGet(event) {
  const callback = String((event && event.parameter && event.parameter.callback) || '').trim();
  const payload = JSON.stringify(getPortfolioData());

  if (!callback) {
    return ContentService.createTextOutput(payload)
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (!/^[A-Za-z_$][\\w$]*(?:\\.[A-Za-z_$][\\w$]*)*$/.test(callback)) {
    throw new Error('Invalid callback name.');
  }

  return ContentService.createTextOutput(callback + '(' + payload + ');')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}`;

const sourcePage = readFileSync(resolve(root, 'Index.html'), 'utf8');
let githubPage = sourcePage.replace(
  /function loadPortfolioData\(\) \{[\s\S]*?\r?\n      \}\r?\n\r?\n      function renderPortfolio/,
  appsScriptLoader + '\n\n      function renderPortfolio'
);

if (githubPage === sourcePage) throw new Error('Could not replace the Apps Script data loader.');

githubPage = githubPage.replace(
  /      loadPortfolioData\(\);/,
  `      const PORTFOLIO_API_URL = '${apiUrl}';\n      loadPortfolioData();`
);

const sourceApi = readFileSync(resolve(root, 'Code.gs'), 'utf8');
const githubApi = sourceApi.replace(/function doGet\(\) \{[\s\S]*?\n\}/, apiDoGet);

if (githubApi === sourceApi) throw new Error('Could not replace the Apps Script web handler.');

mkdirSync(resolve(directory, 'apps-script'), { recursive: true });
writeFileSync(resolve(directory, 'index.html'), githubPage);
writeFileSync(resolve(directory, 'apps-script', 'Code.gs'), githubApi);
