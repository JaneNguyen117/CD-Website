# Security and dependency maintenance

## One-time setup for repository admins

1. In **Settings → Advanced Security**, check the dependency graph and enable Dependabot alerts and security updates. Enable secret scanning, push protection and private vulnerability reporting. An organisation policy may manage these settings.
2. In **Settings → Actions → General**, allow GitHub-owned actions and use read-only workflow permissions. No deployment token, write permission or Actions permission to approve PRs is needed.
3. In [personal notification settings](https://github.com/settings/notifications), enable Dependabot email and web alerts, including high and critical alerts. Enable failed Actions run notifications. Check who receives scheduled run failures, especially after repository ownership changes. Configure alerts for each maintainer who will respond.
4. After the jobs have run, create an active **Settings → Rules → Rulesets** branch ruleset for `main`. Require a pull request, block deletion and force pushes, and require **Site validation**, **Dependency review** and **Cloudflare Pages**. Select the actual check names and apps from GitHub. Require an approving review if another eligible reviewer is available. A comment alone does not count as approval. Keep auto-merge off.
5. Review **npm audit** on every PR. Keep this full-tree check advisory in the ruleset so an unrelated existing advisory cannot block a partial security fix. **Dependency review** blocks new vulnerable packages, including development dependencies. If the graph is unavailable, restore it before accepting changes.

## What runs

- Dependabot alerts and security updates are repository settings. When a fix is available, GitHub can propose a security PR independently of the weekly schedule. If an alert has no PR, check the alert and Dependabot logs for incompatible ranges, overrides or missing upstream fixes.
- On Mondays at 08:00 Vietnam time, Dependabot checks npm and GitHub Actions. It groups routine minor and patch upgrades separately by ecosystem. Major upgrades and security fixes stay outside these groups.
- On PRs targeting `main`, Actions compares dependencies with the base branch and audits the full lockfile. Site CI runs a clean install, type check, static build, regression tests, browser checks and the separate local review build. Neither workflow publishes an artifact or deploys. Cloudflare builds the branch preview independently.
- On the default branch, the audit runs daily at 04:17 and site validation at 04:37 Vietnam time. Both support manual runs after merge. GitHub may delay runs and [disables schedules after 60 days of inactivity in public repositories](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule). Check **Actions** monthly and re-enable inactive schedules. Keep native alerts enabled independently.

## Handling a finding

Aim to address critical findings within 24 hours, high within 48 hours, moderate within 7 days and low within 30 days. These are internal targets. If no patch is available, document exposure, mitigation, owner and next review date privately.

1. Identify the affected path with `npm explain <package>`. Consider build-time tooling as well as code served to visitors. Review npm overrides, Node versions and browser dependencies separately when upstream releases change.
2. Prefer a minimal compatible fix. Check the lockfile diff, registry and integrity fields. Avoid forcing unrelated upgrades. Review GitHub Actions SHA changes against the publisher's release.
3. Run the checks below. Inspect the Cloudflare preview and request independent review for significant changes. If an audit fails, compare with `main` and record any remaining findings.
4. Merge only after release approval. Watch the production deployment and verify HTTPS, redirects, the contact draft, the custom 404 and exclusion of local review tools. Confirm the alert closes. If a regression affects visitors, restore the last known good Pages deployment and revert through a reviewed PR.

## Local checks

Use the Node version in `.node-version`. Run from the repository root.

```sh
npm ci
npm audit --include=dev --audit-level=low
npm run check
npm test
npx playwright install --only-shell chromium firefox webkit
npm run test:browser
npm run review:build
```

The browser script uses the production build from `npm test` on loopback. It blocks external resources, checks key computed styles and detects horizontal overflow. It does not compare screenshots or send email. Check typography with real fonts and review significant visual changes manually.
