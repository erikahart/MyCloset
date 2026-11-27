# My Closet — setup guide

My Closet is a separate app built from the Fox Finds code. It has its own
database and its own website, so **Fox Finds is not touched**.

What it does:
- **Add to closet** — snap a photo; AI fills in type, colors, warmth, how dressy, seasons and occasions.
- **What to wear** — reads today's or tomorrow's weather (your phone's location, or a city/ZIP you save), you pick the occasion, and AI builds 3 outfits from *your* clothes. Tap "I'll wear this" to log it, so it avoids repeats later.
- **My closet** — browse, search, filter, favorite, and edit pieces.
- **Resell or donate** — set any piece to *Resell* (with a price) or *Donate* (free). It appears on your public shop page at `/shop`.
- **Shop requests** — shoppers reserve or claim with a 6-digit email code. Tap **Handed off** and the piece moves to Sold or Donated automatically.

You'll set up three accounts, the same way as Fox Finds: **Supabase** (database),
**GitHub** (code) and **Netlify** (website). About 30 minutes.

---

## 1. Create the database (Supabase)

1. Go to **supabase.com** → **New project**. Name it `mycloset`. Save the database password somewhere safe.
2. When it's ready, open **SQL Editor** → **New query**.
3. Open `supabase/schema.sql` from this folder, copy **all** of it, paste it in, click **Run**. You should see "Success."
4. Go to **Project Settings → API** and copy these three values (you'll need them in step 3):
   - **Project URL**
   - **anon public** key
   - **service_role** key (keep this one secret)

### Turn on the email code for shoppers
Shoppers sign in with a 6-digit code instead of a password.

1. **Authentication → Emails → Magic Link** template: add the code to the email body, e.g.
   `Your My Closet code is {{ .Token }}`
2. **Confirm signup** template: *keep* the existing link and add the same code line. (You'll use the link when you create your own account; shoppers use the code.)
3. *(Optional, recommended)* **Authentication → SMTP Settings**: use the same Resend or Gmail setup you did for Fox Finds so emails come from your own address.

## 2. Put the code on GitHub

1. On **github.com**, click **+** → **New repository**. Name it `mycloset`. Choose **Private**. Click **Create repository**.
2. On the new repo page, click **uploading an existing file**.
3. Unzip `mycloset.zip`, open the `mycloset` folder, select **everything inside it** and drag it onto the page. Click **Commit changes**.

   (This puts `package.json` at the top level of the repo, so you won't need a Base directory in Netlify this time.)

## 3. Put it online (Netlify)

1. In Netlify: **Add new project → Import an existing project → GitHub** → pick `mycloset`.
2. Leave the build settings as detected (Next.js, `npm run build`).
3. Under **Environment variables**, add all four:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon public key |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role key |
   | `ANTHROPIC_API_KEY` | Your Anthropic key (same one as Fox Finds is fine) |

4. Click **Deploy**. Then **Project configuration → Change project name** to something like `mycloset` → your site is `mycloset.netlify.app`.
5. Back in Supabase → **Authentication → URL Configuration**: set **Site URL** to your Netlify address, and add `https://YOUR-SITE.netlify.app/**` under **Redirect URLs**.

## 4. Create YOUR account first

**Important:** the **first account created becomes the closet owner.** Everyone
who signs in after that is treated as a shopper.

1. Open your site → **Sign in** → **First time? Create the owner account**.
2. Confirm the email if asked, then sign in.
3. Go to **Settings** and fill in your home city/ZIP, shop name, and pickup details.
   For your privacy, keep pickup details general (a neighborhood, not a street address). You can email the exact spot after you confirm a request.

## 5. Install it on your phone

Open the site in **Safari** → **Share** → **Add to Home Screen**. It opens
full-screen like an app, same as Fox Finds. When it asks to use your location,
tap **Allow** so outfit ideas match the weather where you are.

---

## Good to know

- **Photos:** one piece per photo, laid flat or on a hanger, works best. iPhone HEIC photos are converted automatically.
- **Outfit ideas need at least a top + bottoms (or a dress).** They get better the more you add. Shoes and a jacket make them complete.
- **Shop photos are public**, but only pieces you set to Resell or Donate appear on the shop. Your closet stays private.
- **AI cost:** each photo and each "Suggest outfits" tap is one small Anthropic API call, billed to the same account as Fox Finds.
- **Weather** comes from Open-Meteo (free, no key needed).
- **Rebranding later:** colors live in `tailwind.config.ts`, fonts in `src/app/layout.tsx` + `src/app/globals.css`, and icons in `public/`.
