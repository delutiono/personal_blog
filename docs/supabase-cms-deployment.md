# Supabase CMS Deployment

## Supabase

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the SQL editor.
3. Enable email/password auth.
4. Create the administrator user with the email configured in `ADMIN_EMAIL`.
5. Confirm buckets exist:
   - `display`, public
   - `originals`, private

## Environment Variables

Set these in local `.env` and in Vercel:

- `PUBLIC_SUPABASE_URL`
- `PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`
- `ADMIN_EMAIL`
- `SITE_URL`

## Migration

Run:

```powershell
npm run cms:migrate
npm run cms:check
```

Use `npm run cms:seed` only for loading the included fixture content into a development Supabase project.

## Vercel

1. Connect the GitHub repository to Vercel.
2. Set the environment variables above.
3. Build command: `npm run build`.
4. Output is managed by the Astro Vercel adapter.

## Admin Workflow

1. Log in at `/admin`.
2. Create or edit posts, notes, or galleries.
3. Save drafts before publishing.
4. Use preview links to inspect unpublished content.
5. Publish when ready.

The first version keeps automatic image resizing, role permissions, search, scheduled publishing, and version history out of scope.
