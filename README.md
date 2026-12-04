# JSG GitHub Stats

A lightweight GitHub statistics API that generates SVG cards for GitHub profiles and repositories.

Powered by Cloudflare Workers and the GitHub REST API.

## Preview

### Account Statistics (Mine)

![Total Commits](https://github-stats.justsomeguest-560.workers.dev/account/total-commits?id=nGwoOKENP7kV2dGBXfhCuU1IlixreWWN)

![Total Files](https://github-stats.justsomeguest-560.workers.dev/account/total-files?id=nGwoOKENP7kV2dGBXfhCuU1IlixreWWN)

![Total Stars](https://github-stats.justsomeguest-560.workers.dev/account/total-stars?id=nGwoOKENP7kV2dGBXfhCuU1IlixreWWN)

![Total Forks](https://github-stats.justsomeguest-560.workers.dev/account/total-forks?id=nGwoOKENP7kV2dGBXfhCuU1IlixreWWN)

![Total Repositories](https://github-stats.justsomeguest-560.workers.dev/account/total-repos?id=nGwoOKENP7kV2dGBXfhCuU1IlixreWWN)

### Repository Statistics (This Repo)

![Commits](https://github-stats.justsomeguest-560.workers.dev/repo/commits?id=nGwoOKENP7kV2dGBXfhCuU1IlixreWWN&repo=github-stats)

![Files](https://github-stats.justsomeguest-560.workers.dev/repo/files?id=nGwoOKENP7kV2dGBXfhCuU1IlixreWWN&repo=github-stats)

![Stars](https://github-stats.justsomeguest-560.workers.dev/repo/stars?id=nGwoOKENP7kV2dGBXfhCuU1IlixreWWN&repo=github-stats)

![Forks](https://github-stats.justsomeguest-560.workers.dev/repo/forks?id=nGwoOKENP7kV2dGBXfhCuU1IlixreWWN&repo=github-stats)

## Features

- Account-wide GitHub statistics
- Individual repository statistics
- SVG cards for GitHub profiles
- Custom labels, text, and optional icons
- Encrypted GitHub token storage
- Cloudflare Workers deployment
- GitHub REST API integration

## Getting Started

1. Open the [setup page](https://github-stats.justsomeguest-560.workers.dev/setup).
2. Create a GitHub Fine-grained Personal Access Token.
3. Grant it read-only access to public repositories.
4. Enter your GitHub username and token.
5. Save your configuration and copy your setup ID.

## API Reference

### Account Endpoints

| Endpoint | Description |
|---|---|
| `/account/total-commits?id=ID` | Total commits |
| `/account/total-files?id=ID` | Total files |
| `/account/total-stars?id=ID` | Total stars |
| `/account/total-forks?id=ID` | Total forks |
| `/account/total-repos?id=ID` | Total repositories |

### Repository Endpoints

| Endpoint | Description |
|---|---|
| `/repo/commits?id=ID&repo=REPO` | Repository commits |
| `/repo/files?id=ID&repo=REPO` | Repository files |
| `/repo/stars?id=ID&repo=REPO` | Repository stars |
| `/repo/forks?id=ID&repo=REPO` | Repository forks |

### Custom SVG

The `/custom` endpoint lets you change the displayed label and text.

    /custom?label=LABEL&text=TEXT

An optional `icon` parameter accepts an HTTPS PNG image URL.

This changes the card's content, not its visual styling.

## Usage

Add an SVG to your GitHub profile README:

    ![JSG GitHub Stats](https://github-stats.justsomeguest-560.workers.dev/account/total-stars?id=YOUR_ID)

Display multiple cards side by side:

    <p align="center">
      <img src="YOUR_SVG_URL" />
      <img src="YOUR_SVG_URL" />
    </p>

## Deployment

The project uses Cloudflare Workers.

Required configuration:

- `TOKENS` - Cloudflare KV namespace for storing encrypted tokens.
- `TOKEN_ENCRYPTION_KEY` - Base64-encoded 32-byte AES-GCM encryption key.

Configure these in your Cloudflare Worker settings before deployment.

## Caching

SVG responses use a 300-second cache duration. GitHub may cache images for longer, so updates might not appear immediately.

## License

See [LICENSE](LICENSE).


