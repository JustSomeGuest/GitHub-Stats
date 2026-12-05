
# JSG GitHub Stats

Beautiful SVG statistics cards for your GitHub profile.

## Account Stats (Mine)

![Total Commits](https://jsg-github-stats.pages.dev/account/total-commits?id=NoSf6MQ0EDqdjWLGI6fp_Z9KXYBRYHxm)
![Total Files](https://jsg-github-stats.pages.dev/account/total-files?id=NoSf6MQ0EDqdjWLGI6fp_Z9KXYBRYHxm)
![Total Stars](https://jsg-github-stats.pages.dev/account/total-stars?id=NoSf6MQ0EDqdjWLGI6fp_Z9KXYBRYHxm)
![Total Forks](https://jsg-github-stats.pages.dev/account/total-forks?id=NoSf6MQ0EDqdjWLGI6fp_Z9KXYBRYHxm)
![Total Repositories](https://jsg-github-stats.pages.dev/account/total-repos?id=NoSf6MQ0EDqdjWLGI6fp_Z9KXYBRYHxm)

## Repository Stats (This Repo)

![Repository Commits](https://jsg-github-stats.pages.dev/repo/commits?id=NoSf6MQ0EDqdjWLGI6fp_Z9KXYBRYHxm&repo=GitHub-Stats)
![Repository Files](https://jsg-github-stats.pages.dev/repo/files?id=NoSf6MQ0EDqdjWLGI6fp_Z9KXYBRYHxm&repo=GitHub-Stats)
![Repository Stars](https://jsg-github-stats.pages.dev/repo/stars?id=NoSf6MQ0EDqdjWLGI6fp_Z9KXYBRYHxm&repo=GitHub-Stats)
![Repository Forks](https://jsg-github-stats.pages.dev/repo/forks?id=NoSf6MQ0EDqdjWLGI6fp_Z9KXYBRYHxm&repo=GitHub-Stats)

## Features

- Account-wide GitHub statistics
- Individual repository statistics
- Custom SVG cards
- Easy integration into GitHub READMEs
- Lightweight SVG-based embeds

## Usage

Add any stats card to your GitHub README using Markdown:

```markdown
![GitHub Stars](https://jsg-github-stats.pages.dev/account/total-stars?id=YOUR_ID)
```

Replace `YOUR_ID` with your account identifier.

### Multiple Cards

Embed multiple endpoints wherever you'd like to display your statistics.

## Available Endpoints

### Account

| Endpoint | Description |
|---|---|
| `/account/total-commits?id=ID` | Total commits |
| `/account/total-files?id=ID` | Total files |
| `/account/total-stars?id=ID` | Total stars |
| `/account/total-forks?id=ID` | Total forks |
| `/account/total-repos?id=ID` | Total repositories |

### Repository

| Endpoint | Description |
|---|---|
| `/repo/commits?id=ID&repo=REPO` | Repository commits |
| `/repo/files?id=ID&repo=REPO` | Repository files |
| `/repo/stars?id=ID&repo=REPO` | Repository stars |
| `/repo/forks?id=ID&repo=REPO` | Repository forks |

## Custom SVG

Create your own card with a custom label and text.

```text
/custom?label=LABEL&text=TEXT
```

### Parameters

| Parameter | Description |
|---|---|
| `label` | Custom card label |
| `text` | Custom displayed text |
| `icon` | Optional HTTPS URL to a PNG image |

Custom cards change the displayed content without modifying the card's visual styling.

## Caching

SVG responses have a cache duration of **300 seconds (5 minutes)**.

GitHub may cache embedded images independently, so updates might take longer to appear.

## License

### MIT License

Copyright (c) 2026 JustSomeGuest

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

- The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

### Disclaimer

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.

IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE,
ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
DEALINGS IN THE SOFTWARE.
```
