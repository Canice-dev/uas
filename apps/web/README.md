This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Database

The Drizzle schema is in `src/db/schema.ts`. Copy `.env.example` to `.env.local`, then set both Neon connection strings:

- `DATABASE_URL` is the connection string used by the app (Neon recommends the pooled URL).
- `DATABASE_URL_UNPOOLED` is optional and used by Drizzle Kit when provided; Neon recommends its direct URL for migrations. Drizzle Kit falls back to `DATABASE_URL` if it is unset.

Generate a migration after changing the schema with `npm run db:generate -- --name <migration_name>`. Review the generated SQL, then apply it with `npm run db:migrate`.

To insert the demo admin and lecturer accounts, set `SEED_ADMIN_PASSWORD`, `SEED_LECTURER_ONE_PASSWORD`, and `SEED_LECTURER_TWO_PASSWORD` in `.env` (each at least 12 characters), then run `npm run db:seed`.

To seed one student with a face reference, set `SEED_STUDENT_REFERENCE_IMAGE` to a local JPEG, PNG, or WebP file (up to 10 MB), set the Cloudinary server credentials, then run `npm run db:seed:student`. The script uploads the image as an authenticated Cloudinary asset and stores its public ID in `face_references.storage_key`. Student details can be changed through the `SEED_STUDENT_*` variables. Both seed commands create the demo faculty and department as needed and can be rerun safely. Apply migrations first.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
