# Codyza Rescue Engine

An evidence-first discovery tool for public open-source repositories. It reads public GitHub signals such as recent commits, open-item count, documentation, and contributor activity without calling a project "dead."

## Run locally

```bash
npm install
npm run dev
```

## Deploy to GitHub Pages

The repository includes a GitHub Actions workflow at `.github/workflows/deploy-pages.yml` that creates a static GitHub Pages site on pushes to `main`.

1. Push this project to a GitHub repository.
2. In **Settings → Pages**, select **GitHub Actions** as the source.
3. Push to `main` (or run the workflow manually from the Actions tab).

The live address will be `https://<github-user-name>.github.io/<repository-name>/`.

The deployed app calls GitHub's public API directly from the visitor's browser. This keeps the GitHub Pages deployment static; public API rate limits still apply.
