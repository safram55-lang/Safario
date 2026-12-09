# SAFARIO

SAFARIO is a Czech-language personal finance and property overview app, built as a responsive web app and installable PWA.

## Features
- Dashboard with assets, debts and net worth
- Income and expense records
- Property and rental overview
- Loans and mortgages
- Investments and savings
- Local browser storage (data stays on this device)

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Android APK
GitHub Actions builds a debug APK on every push to `main`. Download it from the workflow run's Artifacts section. The APK is for testing; a signed release build needs a private signing key.

