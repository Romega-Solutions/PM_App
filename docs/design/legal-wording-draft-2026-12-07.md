# App Terms and Privacy: draft wording for approval

Date: December 7, 2026
Branch: `kirk/app-banig-rebrand` (local, not pushed)
Files: `app/(auth)/terms.tsx`, `app/(auth)/privacy.tsx`
Status: **wording approved by Sir Robbie on December 7, 2026**; in the app on the branch, and on the website branch `kirk/legal-pages`

## Why it changed

Sign-up says "you agree to the Terms and Privacy Policy", but both app pages were short overviews. Privacy even said it did not replace "formal legal terms", and the app had no link to formal ones. The website's full text opens in a pop-up with no direct link, so the app now carries the full text itself. Most of the wording comes from the website's published Terms and Privacy Policy (`PM_Web/src/components/modals/LegalModal.tsx`).

## Terms of Service: what's new

| Section | Change |
| --- | --- |
| Last updated date | New |
| What PinayMate is | New. Uses the About page line "not a marriage or introduction agency" and adds that members may not use PinayMate to offer, sell or arrange a marriage. |
| Agreeing to these terms | From the website |
| Who can join | New in the app: 18 and older, one account, about you. Sign-up already blocks under-18s. |
| Your account | From the website, shortened |
| Respectful behavior | Kept, plus the website's prohibited conduct (false content, spam, illegal use) |
| Your content | From the website, in plain words |
| Safety actions | Unchanged |
| Early-access product | Kept; "intentional matching" became "intentional connection"; adds the website's region/access-group note |
| Paid features | From the website |
| Ending your account | From the website, plus the in-app deletion request |
| Limits of our responsibility | From the website, with "to the extent the law allows" |
| Changes and questions | New |
| "Not a safety guarantee" box | Kept, plus the website's "never send money, passwords, codes or private documents" |

## Privacy Policy: what's new

| Section | Change |
| --- | --- |
| Last updated date | New |
| What we collect | New: the exact data the app stores (email, name, age, Filipina or member abroad, city, photos, profile details, preferences, likes, passes, matches, messages, reports, blocks, verification selfie and photo ID) |
| How we use it | From the website, plus "we do not sell your personal information" |
| What other members see | New: what is shown, what is never shown, and the four Privacy settings controls |
| Verification details | Kept, plus what the uploads are used for |
| Safety reports | Kept, plus: **a report made from a chat includes that conversation, so support can read its messages** |
| Who we share it with | From the website: service providers (hosting, database, email delivery), legal requirements, safety, consent |
| Keeping it safe | From the website |
| Keeping and deleting it | New: in-app deletion request; some records, such as safety reports, may be kept for safety and legal duties |
| Your rights | New: Philippine Data Privacy Act of 2012 rights and the National Privacy Commission |
| Changes | New |
| Removed | "This is a plain-language overview for launch… without replacing formal legal terms" and the old three-item overview |

## Kirk's answers (December 7, 2026)

| Question | Answer | Done in the app |
| --- | --- | --- |
| Agency wording right under RA 10906? | Yes | Kept as drafted |
| Data Protection Officer? | There is none | Contact stays support@pinaymate.com |
| How long records are kept? | Use the standard practice of other apps and websites | Account data deleted or anonymized within 30 days of a deletion request; verification selfie and photo ID deleted within 30 days after review (unless needed for a fraud investigation); safety records such as reports and blocks kept up to 3 years, longer only if the law requires it |
| Which providers to name? | Supabase | "Supabase, which stores our database and photos and sends our sign-in emails" |
| Update the website to match, with a direct link? | Yes | Being done separately in PM_Web |

## Still open (for Sir Duane)

1. ~~Approve the wording as a whole.~~ Approved by Sir Robbie on December 7, 2026.
2. **Make the retention periods true in practice.** Deletion requests are handled by support today; someone must delete account data within 30 days, delete verification uploads after review, and purge safety records after 3 years. Otherwise the policy promises something we don't do.
3. **No DPO.** The Philippine Data Privacy Act and National Privacy Commission rules expect a personal information controller to designate a Data Protection Officer. Worth confirming with whoever handles legal.
4. If the web version of the app is hosted on Vercel, decide whether to name Vercel too.
