# The Neuron Prompt Tips Scraper

Scrapes prompt and AI tip sections from The Neuron newsletter archive into dated files.

## Setup

```bash
npm install
```

## Run

```bash
npm run scrape
```

By default, this scans archive pages from page 1 until it reaches issues older than 18 months and writes Markdown files to `tips/` named `YYYY-MM-DD.md`.

## View the SPA

Build the browser data from the scraped Markdown files:

```bash
npm run build:data
```

Serve the static app:

```bash
npm run serve
```

Open `http://localhost:4173`. The app lists months and shows all tips for the selected month, with search within that month.

## Useful options

```bash
npm run scrape -- --out tips --since 2025-02-03
npm run scrape -- --start-page 40 --max-pages 1 --out tips-sample --verbose
npm run scrape -- --format text --out tips-text
npm run scrape -- --no-force
```

Options:

- `--out <dir>`: output directory, default `tips`
- `--since <YYYY-MM-DD>`: earliest issue date, default 18 months ago
- `--start-page <number>`: archive page to start from, default `1`
- `--end-page <number>`: archive page to stop at
- `--max-pages <number>`: maximum archive pages to scan
- `--delay-ms <number>`: delay between archive page requests, default `350`
- `--concurrency <number>`: concurrent issue requests, default `3`
- `--format <markdown|text>`: output format, default `markdown`
- `--dry-run`: print planned writes without creating files
- `--no-force`: skip existing output files
- `--verbose`: print issues skipped because no tip section was found
