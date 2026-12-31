# Fern Ad Blocker

Fern 2.2 filters browser requests and hides ad spaces on desktop Vivaldi, Google Chrome, Brave and Microsoft Edge. It uses Manifest V3 and runs locally. No build step, telemetry or automatic list downloads.

<p>
  <img src="docs/popup.png" width="29%" alt="Fern popup showing the simulated rule test results">
  <img src="docs/options.png" width="69%" alt="Domain editor showing sample blocked and paused domains">
</p>

*Chromium screenshots from the test run. The popup was opened as a standalone page, so its site controls are disabled.*

## Install or upgrade

1. Download the repository ZIP from **Code** and extract it to a permanent folder, or clone the repository.
2. Open the extensions page below and enable **Developer mode**.
3. Choose **Load unpacked** and select [Fern2](Fern2), the folder containing manifest.json. Refresh existing tabs.
4. Open Fern on an ordinary web page and select **Test rules**. With default settings the simulated ad and tracker should be blocked and the control allowed.

| Desktop browser | Address | Testing tip |
|---|---|---|
| Vivaldi | `vivaldi://extensions` | Its built-in blocker may intercept requests first. |
| Chrome | `chrome://extensions` | Open the Extensions menu to pin Fern. |
| Brave | `brave://extensions` | Shields can block ads before Fern sees them. |
| Edge | `edge://extensions` | Tracking prevention can also affect the counts. |

**Upgrading from 2.0 or 2.1** — Copy the two domain lists as a backup. Replace the files inside your original extension folder, keeping the same path. Click **Reload** on Fern's extensions card. Check the two global switches and reload open pages when ready. Each browser profile has separate settings.

## Strict mode

Enable **Strict mode** in the toolbar popup to turn on all seven optional third-party filters, or open **Choose filters** to customize them. The master checkbox changes only these extras. A dash means some are on. Reload open pages after changing settings. Check the switches again after updating Fern.

| Optional filter | Possible side effect |
|---|---|
| Consent tools | Privacy controls can disappear. Blocking the script does not reject cookies or record a choice. |
| A/B tests | Personalized pages or feature flags can fail. |
| Email tracking | Embedded newsletter forms or images can disappear. |
| Live chat | Support widgets may stop working. |
| Social widgets | Social login and embeds may fail. |
| Device telemetry | Embedded diagnostics can stop. This only filters browser requests. |
| Affiliate networks | Shopping and referral widgets may stop working. |

Direct navigation is excluded from these seven lists. Turn off individual filters as needed. **Test rules** simulates one request per category and a control locally. A public benchmark measures all active protection together, including browser, DNS and other extensions.

## Everyday use

- **Pause on this site** saves a hostname exception including its subdomains. Reload when ready to apply it fully. Save any form work first. Resuming removes all exceptions covering the hostname, which may affect sibling sites under a parent exception.
- **Pick element** highlights a target. Click to hide matching elements across the hostname or press Escape to cancel. **Undo hide** removes the newest selection. A selection can persist even when automatic ad hiding is off. Pausing the site suspends both after reload.
- **Manage domains & export** opens a full editor. Enter one hostname per line. International names are stored as ASCII Punycode. A blocked domain includes its subdomains and applies to embedded requests even when the global switches are off. Direct top-level visits remain allowed. Site exceptions take priority.
- **Import** merges up to 5 MB of text into blocked domains. Plain domains, common hosts entries and simple `||domain^` lines are supported. Advanced rules and exceptions are skipped, so avoid lists that depend on exceptions. Check the skipped count before saving. A failed save keeps the previous browser rules.
- **Export** downloads each editor's current contents, including unsaved edits, as normalized plain text. Restore paused sites by pasting the saved text into **Pause Fern on**. These exports exclude element picks and switches.
- **Activity** shows recent blocking rule matches for the current tab over five minutes when available. It excludes site exceptions and cosmetic hiding. It can span reloads. The badge uses the browser's own action count, so totals can differ.

## Coverage and limitations

The starter lists are hand-maintained selections of common advertising, bidding and analytics domains plus URL patterns. Domain rules target third-party requests. Some path filters also match first-party requests. The [cosmetic selectors](Fern2/hide.js) target common ad containers and some sponsored feed items. They run in the main document at document end, so some content can flash briefly.

Expect misses on first-party promotions, in-stream video, YouTube ads and sites using anti-adblock measures. Fern does not implement full EasyList syntax or scriptlets. The picker cannot target individual elements inside embedded frames or closed shadow trees. Site redesigns can make selections inaccurate. Browser-protected pages may restrict extensions. If content disappears, undo a pick or pause Fern and reload.

## Updating bundled lists manually

Start from a reviewed local domain or hosts extract, for example a subset of [StevenBlack hosts](https://github.com/StevenBlack/hosts). Check the upstream terms and retain any required notices before redistributing data. The bundled lists do not update over the network.

Run from the repository root with Node.js 22 or later. Use a separate output path to avoid truncating the source file.

```sh
node scripts/build-list.cjs ads reviewed-hosts.txt > candidate.json
git diff --no-index Fern2/ads.json candidate.json
```

The builder merges and deduplicates domains into the first rule, retains URL patterns and rejects lists containing exception lines. Review skipped lines, false positives and broad parent domains. After a successful review, replace Fern2/ads.json with the candidate. Use `tracking` and Fern2/tracking.json for analytics. Remove stale entries manually. Run tests and reload the extension to check browser limits. Dynamic IDs 1 and 2 hold exceptions and custom blocks. Ads start at 100 and tracking at 1000.

## Privacy and permissions

Fern uses declarativeNetRequest for filtering, activeTab for the toolbar and recent matches, and storage for local per-host picker selectors. Content scripts run on HTTP and HTTPS pages to apply cosmetic hiding and support picking. The extension stores selected hostnames, selectors and domain settings in the browser profile. It keeps no separate browsing log. Treat exported lists as private.

## Development and verification

Run the offline simulations from the repository root with Node.js and a POSIX shell.

```sh
sh scripts/test.sh
```

For the unpacked-browser smoke test, use a clean checkout with Playwright and its Chromium build.

```sh
npm install --no-save --ignore-scripts playwright@1.56.1
npx playwright install --with-deps chromium
node tests/browser.cjs
```

[GitHub Actions](.github/workflows/test.yml) runs both suites on pull requests and pushes to main. The browser test exercises Chromium's rule matcher, saves and exports domains, checks the popup and hides a fixture ad. Successful runs retain PNGs in the **fern-screens** artifact for seven days.

Before release, check the toolbar in each target browser. Type into a form, pause Fern and verify the input survives until you choose to reload. Resume and reload. Pick a harmless element on a test page, revisit the page, then undo the selection. Check that domain exports round-trip and compare site behavior with other blockers accounted for.

## License

[MIT](LICENSE) © 2026 DrWhite1.
