# Hosting your own copy

The Assessment Builder is a static website: HTML, JavaScript, CSS and JSON files. There is no server code and no database, so any service that can serve files can host it. Free tiers are enough for a whole district.

You need the built folder, `dist/`. Either download a release zip from the repository's Releases page (it contains `dist/` already built), or build it yourself:

```
npm install
npm run build
```

Everything below uploads that `dist/` folder.

## Option 1: Netlify (about 10 minutes, free)

1. Create a free account at netlify.com.
2. Choose **Add new site**, then **Deploy manually**.
3. Drag the `dist/` folder onto the page.
4. Netlify gives you an address like `something.netlify.app`. Under **Domain management** you can use your own address, for example `assessments.yourdistrict.org`.

To connect it to your own copy of the repository instead (so changes deploy themselves): **Add new site → Import an existing project**, pick the repository, build command `npm run build`, publish directory `dist`.

## Option 2: Cloudflare Pages (free)

1. Create a free Cloudflare account.
2. **Workers & Pages → Create → Pages → Upload assets.**
3. Upload the `dist/` folder.
4. Add a custom domain under the project's **Custom domains** tab.

Or connect the repository with build command `npm run build` and output directory `dist`.

## Option 3: GitHub Pages (free)

1. Fork or copy this repository into your district's GitHub organization.
2. In the repository, **Settings → Pages → Source: GitHub Actions**, and use the "Static HTML" starter, pointing it at `dist/` after a build step, or commit a built `dist/` to a `gh-pages` branch.
3. The site appears at `https://<your-org>.github.io/<repo>/`. It works in a subfolder because every path in the site is relative.

## Option 4: Your district's own web server

Copy the contents of `dist/` into any folder your web server serves (IIS, Apache, nginx, or a file share behind one). No special configuration is needed. Make sure `.json` files are served with type `application/json` (most servers already do).

## After it is online

- Edit `site.config.json` on the server to add your district name, logo and colors. No rebuild needed. See [CUSTOMIZING.md](CUSTOMIZING.md).
- The site sends a `noindex` instruction so search engines skip it. If you want it found by search, remove the `robots` line from the three `index.html` files and the `_headers` file.

## Collecting student answers (optional)

Out of the box, the student view is a practice screen: answers stay in the student's browser and are gone when the tab closes. That is deliberate. It means the public site never handles student data.

A district that wants answers collected can connect the student view to storage it already controls. The simplest route for a Google district:

1. Make a Google Sheet in your district's Google Workspace.
2. Add an Apps Script web app to it that accepts a POST and appends a row (student name or ID, assessment title, each answer, score).
3. Deploy the web app inside your domain only, and put its URL in `site.config.json` as `collectResponsesUrl`.

The add-on that uses `collectResponsesUrl` is on the roadmap. Until it ships, the setting does nothing. Because the Sheet is yours, the data stays under your district's agreements and never passes through Free the Learn.
