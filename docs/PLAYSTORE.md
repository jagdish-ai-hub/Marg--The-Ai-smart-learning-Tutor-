# Putting Marg on the Play Store

The Android app is the website in an app wrapper (a Trusted Web Activity), so
updating the website updates the app.

## Fix these before real students use it
- **Age.** Gemini API terms require 18+ and bar apps under-18s are likely to
  use. A consent popup does not change that. Either launch for 18+, or switch
  `AI_PROVIDER` to one whose terms allow minors. For under-18s, India's data
  protection law also needs verifiable parental consent; get advice.
- **Privacy page.** Fill in company name and contact email in
  `frontend/privacy.html` and have it checked.
- **Google sign-in.** The shared test credentials show Neon's name. Add your own
  Google client in Neon, and add your site under Neon Auth trusted domains.
- **Database.** Signed-in history needs `DATABASE_URL`. Without it, data is lost
  on every restart.
- **Guest limit** is 10 messages in total (`GUEST_MESSAGE_LIMIT`).

## Steps
1. In Render, choose New -> Blueprint, pick this repository and fill in the keys.
   Open the address on a phone and try a photo.
2. Go to https://www.pwabuilder.com, enter the address, choose Android, and
   download the package. Keep the signing key file safe.
3. Set `ANDROID_PACKAGE_NAME` and `ANDROID_SHA256` in Render (both come with the
   download; after uploading, also add Play's app signing SHA-256, comma
   separated). Check `/.well-known/assetlinks.json` shows them.
4. In Play Console, create the app and upload the `.aab` to a test track first.
5. Fill in: privacy policy `https://YOUR-SITE/privacy`, account deletion link
   (the same page), data safety, content rating, and target age 18+.
6. Organisation accounts are generally not subject to the 12 testers for 14 days
   rule. Confirm your Console shows the account as an organisation.

## Questions and copyright
Practice questions are written by AI and labelled that way. No previous year
papers are stored or shown as such. Do not add them without permission.
