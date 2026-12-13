# Security

Foyer runs on a television in someone's home, next to their accounts and their console. Please report security problems privately.

## Reporting

Use GitHub's private vulnerability reporting: open the repository's **Security** tab and choose **Report a vulnerability**. Please do not open a public issue for a security problem.

Include what you found, how to reproduce it, and what an attacker could do with it. You will get an answer as soon as the maintainer can give one; this is a one-person, research-stage project, so there is no guaranteed response time.

## Supported versions

Foyer is a prototype (0.x). Only the latest commit on `main` is supported. There is no TV release yet.

## What counts

- A theme package that passes the validator but runs code, loads anything from the network, hides the trial bar, or blocks the way back to the built-in theme.
- Any way for a theme, a content pack or a feed to read data it should not, such as installed apps or stored settings.
- Credentials or personal data appearing in the repository, its history, build output or logs.
- Anything in Foyer that could affect the TV's own settings, Game Mode, picture quality or connected devices.

## What does not

- Problems that need root access to the TV, or a modified webOS.
- Vulnerabilities in LG webOS, Chromium or other upstream software: report those to their vendors.
- Artwork in a private content pack you built yourself.

## Handling secrets

Foyer never needs a key to run. The optional artwork tools read TMDB and SteamGridDB keys from a local `keys.env` that Git ignores. CI checks every commit for credentials, private paths and unlicensed media (`npm run check:secrets`).
