# Contributing

Bug reports and pull requests are welcome.

## Reporting a bug

Use the bug report form, and include your browser version, theme, zoom level and a screenshot. Check first whether the problem goes away with **Classic page**.

## Making a change

1. Fork the repository and create a branch.
2. Load the `extension` folder as an unpacked extension.
3. Run `npm run format`, `npm run lint` and `npm test`.
4. Open a pull request that says what changed and why. Add screenshots for visual changes.

## Guidelines

- Keep features independent, so a change at YouTube breaks as little as possible.
- Do not send user data anywhere.
- Tuvora does not bypass YouTube's stream protection. Changes that download full videos will not be accepted.
