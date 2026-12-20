# Instagram DMs straight into the CRM

When this is set up, every DM to @decorique_club lands in the CRM's **Inbox**, and the first message
from someone new becomes a **Lead** (source: Instagram) in the pipeline with their message as the note.
Replies you send from the Instagram app show up in the same conversation.

How it works: Instagram → Meta webhook → Supabase Edge Function `instagram-webhook` → `ingest_instagram()`
in the database. Nothing passes through any other service.

Before you start: run `sql/dashboard.sql` and then `sql/crm-v3.sql` in Supabase (SQL Editor).

## 1. Instagram account (2 minutes, on your phone)
1. The account must be a **Professional** account (Business or Creator): Instagram > Settings > Account type and tools.
2. Instagram > Settings > Messages and story replies > Message controls > Connected tools >
   turn on **Allow access to messages**.

## 2. Meta app (10 minutes, on a computer)
1. Go to developers.facebook.com > My Apps > **Create app**. Pick the use case
   **"Manage messaging & content on Instagram"**. Name it "Decorique CRM".
2. In the app: Instagram > **API setup with Instagram login**.
3. Under *Generate access tokens*, **Add account** and log in as @decorique_club. Copy the token. This is
   `IG_ACCESS_TOKEN` (it lets the CRM show the sender's name and @handle).
4. App settings > Basic: copy the **App secret**. This is `IG_APP_SECRET`.
5. Make up a long random string (e.g. from a password manager). This is `IG_VERIFY_TOKEN`.

## 3. Supabase Edge Function (5 minutes)
1. Supabase > **Edge Functions** > Deploy a new function > *Via editor*. Name it exactly `instagram-webhook`.
2. Paste the contents of `supabase/functions/instagram-webhook/index.ts` and deploy.
   (Or with the CLI: `supabase functions deploy instagram-webhook --no-verify-jwt`.)
3. Open the function > Details: turn **off** "Enforce JWT verification" (Meta can't send a Supabase login).
   The function checks Meta's signature on every request instead, so this stays safe.
4. Edge Functions > **Secrets**: add `IG_VERIFY_TOKEN`, `IG_APP_SECRET` and `IG_ACCESS_TOKEN`.

## 4. Connect the webhook
1. Back in the Meta app, Instagram > API setup with Instagram login > **Configure webhooks**:
   - Callback URL: `https://cbkzelyrgxfazcqwunqu.supabase.co/functions/v1/instagram-webhook`
   - Verify token: the `IG_VERIFY_TOKEN` you made up
   - Click **Verify and save**, then subscribe to the **messages** field.
2. Turn on webhook subscriptions for @decorique_club in the same section.
3. Send a DM to @decorique_club from another account. It should appear in the CRM Inbox and as a new Lead within seconds.

## 5. Going live for everyone
While the Meta app is in **Development** mode, only people with a role on the app (admins, testers)
trigger the webhook. To receive DMs from the public, switch the app to **Live**. Meta asks for:
- a privacy policy URL (a short page on decorique.club is fine),
- **App Review** for the `instagram_business_manage_messages` permission (they want a short screen
  recording of a DM arriving in the CRM), and possibly **business verification**.
Review usually takes a few days. Until then, test with your own accounts added as testers.

## Notes
- The access token from step 2.3 lasts about 60 days. When names stop appearing on new leads, generate a
  new one and update the secret. Leads still arrive without it, just named "Instagram 1234".
- A person who already has an open order (Lead, Quoted or Confirmed) doesn't create a second one; their
  new messages join the existing conversation.
- Nothing is sent back to Instagram automatically. Reply from the Instagram app (the Inbox has an "Open in
  Instagram" button), so you never risk Meta's 24-hour messaging rules.
