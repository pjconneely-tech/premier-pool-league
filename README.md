# Premier Pool League — GitHub-ready v0.10

Family competition tracker. No database, personal access token, external fonts or paid services required. The website is read-only. The sole administrator signs in to GitHub and runs the management workflow.

## Initial setup (desktop)

1. Create a new **public** repository named `premier-pool-league` on your GitHub account, using `main` as the default branch. Do not add collaborators with write access.
2. Extract the package and copy its contents (including the hidden `.github` and `.gitignore` entries) into the local repository folder. Commit and push to `main` using GitHub Desktop or Git. Do not upload the ZIP as a single file. Do not commit the generated `dist` folder.
3. In repository **Settings → Pages**, choose **GitHub Actions** as the Source. Do not add one of the suggested workflows; the package already includes one. If the first automatic run failed because Pages was not enabled, run `publish` manually as below.
4. In **Settings → Actions → General**, allow GitHub's official actions. Keep default token permissions restricted; the workflow grants its own required permissions. Direct pushes from the workflow to `main` must be allowed (a branch protection rule requiring pull requests would block the result commits).
5. In **Actions → Manage Premier Pool League → Run workflow**, choose branch `main`, operation `publish`, then run. Wait for the green check on both jobs. Open the published URL in the deployment job or Settings → Pages. Restrict the `github-pages` deployment environment to `main` if configuring deployment branches.

## During competition (phone or desktop)

Use a mobile browser signed into GitHub (request desktop site if the Actions controls aren't visible). Bookmark the repository's Actions page and the public site. Select **Manage Premier Pool League → Run workflow** on `main`.

| Operation | Participants | Match | Score |
|---|---|---|---|
| `publish` | ignored | blank | blank |
| `draw` | choose 5, 6 + MPC, 6 + EOR, or 7 | blank | blank |
| `record` | ignored | `L1` | `2-0` |
| `record` | ignored | `T1-1` | winner initials e.g. `TTK` |
| `record` | ignored | `THIRD` | `4-2` |
| `record` | ignored | `FINAL` | `5-3` |
| `clear` | ignored | displayed reference | blank |
| `reset` | ignored | blank | blank |

The default five participants are CMC, BJC, TTK, MMC and PJC. MPC and EOR remain optional for future draws. Choose `5 players` for the initial competition unless EOR confirms, in which case choose `6 players + EOR`.

League matches consist of exactly two frames; valid scores are `2-0`, `1-1` and `0-2`. Wins earn three points, draws one, losses zero. The grand final and third-place playoff remain best of nine and best of seven, respectively.

Scores are always in the **left player–right player** order shown on the public site. The short references are visible in Fixtures, Tie-breaks and Finals. Tie-break references can change if earlier results are corrected. Refresh the public site after each successful deployment before entering another score. Submit only one workflow at a time; GitHub concurrency can cancel older pending runs if you submit several at once. Check that the run completed successfully. If the commit succeeded but deployment failed, run `publish` to deploy the stored state without changing the scores.

Before the first result, `draw` can regenerate fixtures and choose optional participants. The initial five-player fixtures are provisional; an official draw is mandatory before recording results. After the first result, fixtures stay locked even if all scores are cleared. `record` also corrects a result. Changing a league result clears dependent tie-breaks and playoff results; changing a tie-break clears dependent later rounds and playoff results. If any affected scores exist, the workflow rejects the change unless **Confirm destructive changes** is checked. `reset` always requires confirmation; it restores provisional five-player setup and clears the competition. Draw again to start. Prior data remains in Git history. Do not put personal information into inputs or the repository: repository contents and workflow logs are public.

## Local verification

With Node.js 22+ installed: `node scripts/test.mjs` then `node scripts/build.mjs`. Open `dist/index.html` directly in a browser. This generated page is a read-only snapshot of `data/competition.json`. The same competition engine is used for validation and public standings. No npm install required.

For an existing v0.9 deployment, wait for any active workflow to finish, fetch and pull the latest changes, then replace only the five files in the v0.10 update (do not overwrite `data/competition.json`). Push to `main` and verify the deployment. The existing competition data is preserved: if the previous competition was only a test, use `reset` with confirmation after deployment to show the new provisional five-player roster. Run `draw` once attendance is confirmed. Do not reset a real competition whose results you want to keep.
