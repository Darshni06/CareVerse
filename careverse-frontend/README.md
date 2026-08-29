# CareVerse — Phase 1 Frontend

React (Vite) shell for CareVerse, ready to deploy to S3 + CloudFront.

## Local dev
```
npm install
npm run dev
```

## Production build (run this before uploading to S3)
```
npm run build
```
This creates a `dist/` folder — **that folder's contents** (not the folder itself) are what you upload to S3.
