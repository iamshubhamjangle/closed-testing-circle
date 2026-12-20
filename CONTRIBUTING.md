# Contributing to Closed Testing Circle

Closed Testing Circle is open source ([https://github.com/iamshubhamjangle/closed-testing-circle](https://github.com/iamshubhamjangle/closed-testing-circle)) and free for everyone, and contributions are welcome. The project and the hosted service are owned and managed by Shubham, who has the final say on what gets merged.

## Before you start

- For anything bigger than a small fix, open an issue first so we can agree on the approach before you spend time on it.
- Read [PRODUCT.md](PRODUCT.md) for design context and [docs/requirements.md](docs/requirements.md) for what the app should do.
- Follow the setup steps in the [README](README.md). Use the dummy-data seed (`npm run db:seed`) to try cohort flows locally. Never commit `.env.local` or any secret.

## Opening a pull request

1. Fork the repo on GitHub and create a branch from `main`, named for the change (`fix/checkin-timezone`, `feat/leaderboard`).
2. Keep each PR focused on one thing. Smaller PRs get reviewed faster.
3. Run `npm run lint` and `npm run typecheck` (and `npm run build` for larger changes) and fix what they report.
4. If you changed the database schema, run `npm run db:generate` and commit the generated migration in `drizzle/`.
5. **Add screenshots or a short screen recording for any UI change**, before and after, on desktop and mobile widths.
6. Fill in the PR template. In particular, **summarize what changed and why**, and how you tested it.
7. Be patient and responsive to review comments. Maintainers may ask for changes or decline a PR that doesn't fit the project's direction.

## Code guidelines

- TypeScript, no `any` without a reason. Validate inputs with zod, on both client and server.
- Use the existing shadcn/ui components and Tailwind styles instead of adding new UI libraries.
- Don't weaken Row Level Security or add the Supabase anon key (see the README notes).
- Don't add trackers, ads or third-party scripts. Anything that changes what data we collect must also update the Privacy Policy in `src/content/legal.ts`.

## Sign your commits (DCO)

We use the [Developer Certificate of Origin](https://developercertificate.org/) instead of a heavy CLA. Add a sign-off to every commit:

```
git commit -s -m "Fix check-in streak calculation"
```

This adds a `Signed-off-by: Your Name <you@example.com>` line and means you wrote the change (or have the right to submit it) and agree it is licensed under the project's [MIT License](LICENSE). You keep the copyright on your contribution.

## Reporting bugs and security issues

Open an issue on GitHub with steps to reproduce, what you expected, and screenshots if relevant. For security problems, don't open a public issue; contact the maintainer privately instead.

## Conduct

Be respectful and constructive. The [Community Guidelines](src/content/legal.ts) describe the standards we expect from members, and the same spirit applies here.
