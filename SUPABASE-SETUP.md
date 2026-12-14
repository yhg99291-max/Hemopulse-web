# Connect Supabase for accounts and facilities

The screenshot error `Account signup is not configured.` means the website reached the FastAPI backend. The backend replied that it has no Supabase URL/key configured yet. The website and screening service can run without Supabase; account creation and the facility directory cannot.

## Add the local settings

1. In the HemoPulse project root, copy `.env.example` and name the copy `.env`.
2. Open `.env` in VS Code.
3. In the Supabase dashboard, open your project’s **Settings → API** and copy the **Project URL** and the public **anon** key into these two lines. On newer Supabase projects, use the **publishable** key (it starts with `sb_publishable_`) in the `SUPABASE_ANON_KEY` value:

```dotenv
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-public-anon-key
```

Replace the example values with your own. Keep the values on one line and do not add quotes. Do not use a `service_role` or secret key. Keep `.env` on your computer; it is excluded from Git and from the downloadable project ZIP.

## Enable email sign-in

In Supabase, open **Authentication → Providers → Email** and enable email/password sign-in. In **Authentication → URL Configuration**, set the local site URL to:

```text
http://127.0.0.1:5173
```

If email confirmation is enabled, new users must confirm the message Supabase sends before signing in.

## Allow facility reads

To use the facility directory, run the provided `supabase/grant_facility_catalog_read.sql` in the Supabase SQL Editor. It grants read-only access to the public facility catalog for the anon role.

## Restart and try again

Stop the backend terminal with **Ctrl+C**, then start it again. The backend loads `.env` when it starts. Reopen the site, create an account, and check your email if confirmation is enabled. The local frontend does not store your Supabase key.

