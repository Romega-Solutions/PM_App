# PinayMate app redesign plan

December 2026. Build window: Dec 6 to the Dec 11 beta. Builds on the Banig rebrand (branch `kirk/app-banig-rebrand`).

## Goal

A calm app where people and photos do the talking. Each screen has one job. Guidance shows up once, at the moment it matters.

## What's wrong today

Measured in the web build, demo mode, phone size:

| Screen | Before the first real content | Problem |
|---|---|---|
| Discover | 3 notices, about 60 words | Swipe hints, LIKE/PASS/SUPER stamps, 4 buttons, "Demo profile" badge twice per card |
| Liked You | 2 notices, about 55 words | The tab is "Liked You" but the screen says "Your Matches". Every card repeats "Report concerns anytime" plus Unmatch, Report and Message |
| Messages | 2 notices | All/Unread/Active filters, an "Active now" row and a search bar for 8 chats |
| You | 2 notices, about 250 words on the page | A "Foreigner" badge on your own profile, and a demo-only account switch |

Patterns behind it:

1. **Notice cards stacked above the content** on every tab (icon, bold title, paragraph).
2. **Safety copy repeated everywhere** instead of shown once where it matters.
3. **Internal words in the UI:** "Supabase", "seeded", "live data", "match checks pass".
4. **Duplicate controls:** three ways to say "see details", and three ways to say "like".
5. **The guard script requires the clutter.** `scripts/check-product-design-contract.mjs` pins about 40 copy strings ("Discovery depends on privacy settings", "Report concerns anytime", "Never share codes", ...). The build fails if a screen drops them.
6. **Off-brand demo content:** one seed photo is swimwear.

## Rules for every screen

1. **One job per screen,** and one primary button.
2. **At most one notice per screen.** It can be dismissed and is never more than 2 lines.
3. **Word budget:** about 25 words of app text on a main tab, not counting members' own content.
4. **Say it once, where it matters.** Safety tips appear in an empty chat. Report and Block sit in the ⋯ menu on a profile and in a chat.
5. **No internal words.** Demo mode is one small "Preview" pill in the header.
6. **Two fonts:** Hello Paris for screen titles and names, DM Sans for everything else.
7. **One accent:** the primary button is solid rosas (#B31460) with white text. There are no gradients or borders on every card.

## New structure: 3 tabs

**Discover · Chats · Profile**

"Liked You" and "Messages" merge into **Chats**. New matches appear as a row of photos at the top, and conversations are listed below.

### Discover: one profile, scroll it

- The first photo fills the screen, with name, age, city and a verified tick.
- Scrolling shows the rest:
  - "Looking for" in one line
  - About (up to 300 characters)
  - Photos interleaved with up to 2 short answers
  - Up to 5 interests
  - Languages
- Fixed at the bottom: **Pass** (outline) and **Like** (solid). Report and Block are in the ⋯ menu at the top right.
- Removed: Super like, the stamps, swipe hints, badges, the Details button and every notice.
- When there's no one left: "You've seen everyone for now", with an **Adjust filters** button.

### Chats

- A "New matches" row of photos.
- Each chat row shows a photo, the name, the last message, the time and an unread dot.
- Removed: the filter tabs, "Active now" (it also exposes online status), notices, and search under 10 chats.
- **Chat screen:**
  - The header shows the photo, the name and a ⋯ menu (Report, Block, Unmatch).
  - An empty chat shows the single safety tip: "Never send money or share codes with someone you've just met."

### Profile

- Your photo, name, age, city and verified state.
- Only one card: **Get verified** (shown until you are verified).
- **Edit profile** and **Preview my profile**.
- Settings as one grouped list: Discovery preferences, Notifications, Privacy and safety, Help, About, Log out. The settings pages keep their controls but lose their intro paragraphs.

## Sign-up: about 10 screens become 5

1. **Create account:** email, password and the terms line. Email verification stays, because it's a system step.
2. **About you:** first name, birthday, who you are (the wording waits for Sir Robbie and Sir Duane), city.
3. **Photos:** at least 3 (the profile-completion trigger counts 3).
4. **Looking for:** your goal and an age range.
5. **You're in:** "You're hidden from others until you're verified." Two buttons: **Get verified** and **Later**.

Phone and ID verification move to **Get verified** on Profile. Location becomes a permission prompt on first use of Discover, with city as the fallback.

**Built Dec 6:** step 1 also asks "I am" (the old who-are-you screen now redirects to it). Step 2 asks age, not birthday, because the database stores age; city is saved as a manual location, so the location screen is no longer in sign-up. Distance keeps its default (50 km). "Get verified" on step 5 opens the existing verification upload until Profile is rebuilt.

The database already shows only verified members in discovery (`p.is_verified = TRUE` in the discovery read model). So unverified people stay hidden from others without a backend change.

## Foundation (built first)

- **Theme: light mode first, like the website** (Kirk's decision, Dec 6):
  - Paper background, white cards and petal for pressed rows and notices.
  - Plum text, mauve secondary text, one rosas button per screen.
  - Buri is a fill only (it's too light for text), with plum text on it. The verified mark is luna blue.
  - Plum is kept for text laid over photos, the app icon and the splash.
  - An 8-point spacing grid with 20px side padding. Cards have a 20px corner radius and buttons 16px.
  - A dark version can follow after the beta.
  - `app.json` switches `userInterfaceStyle` to `light` once the last old dark screen is replaced (Dec 11).
- **Components** (`src/components/ui/`): Screen, Header, Button (primary, secondary, ghost), IconButton, ListRow, Section, Chip, Avatar, PhotoFrame, Notice, EmptyState, ActionSheet (⋯ menu), TextField.
- **Scope:** screens change only their view layer. API calls, hooks, stores and Supabase code stay as they are.

## Guard scripts

The product design contract should check **behaviour, not sentences**:

- Report and Block can be reached from a profile and from a chat.
- The safety tip shows in an empty chat.
- Profile cards show no contact details.
- Launch-state wording stays accurate.

The launch-file contract gets the same change. This is Sir Duane's guard, so the change needs his OK.

## Schedule

| Day | Work |
|---|---|
| Sat Dec 6 | This plan, the components, the contract rewrite (done: `src/ui`, commit 3604eb2) |
| Sun Dec 7 | Discover and the full profile view |
| Mon Dec 8 | Chats, the chat screen, the ⋯ menu |
| Tue Dec 9 | Sign-up in 5 steps and Get verified |
| Wed Dec 10 | Profile and settings, welcome, empty and error states |
| Thu Dec 11 | Android device check, all checks, screenshots, PR to Sir Duane |

**Cut line:** if we are behind on Dec 9, settings pages get restyled only, and sign-up keeps its steps with the new layout.

## Risks

- **Five days for the whole app.** Sir Duane's review time is the tightest part.
- **Open PRs touch the same screens:**
  - #31 (profile photo upload) and Belle's #36 (photo sanitizer) touch the photos step.
  - #28, #30 and #32 are also open.
  - Keeping the API layer untouched limits conflicts. We rebase daily.
- **Voice and video calls** are off for launch (launch-state matrix), so the chat screen has no call buttons.
- **Native-only issues:** the web preview can't show the icons, the splash or the keyboard behaviour, so the Android check on Dec 11 is required.

## Needed from Sir Robbie and Sir Duane

1. Approve 3 tabs and the scrolling profile in Discover.
2. Sir Duane: OK to rewrite the product design contract around behaviour.
3. Sir Duane: confirm unverified members can browse Discover (they stay hidden from others).
4. ~~The wording for "I'm a Foreign Man" in sign-up~~: answered. Use neutral labels "In the Philippines" and "Outside the Philippines" with no gender assumptions, and collect nationality for members outside the Philippines.
5. ~~Voice and video calls~~: answered. `docs/release/PINAYMATE_LAUNCH_STATE_MATRIX.md` says calls are off for launch, so the redesign hides the call buttons.
6. ~~Replace the swimwear seed photo~~: done. The sample profile "Angela" and her two beach photos were removed.
7. Dark mode and woven Banig patterns are deferred to post-beta (beta ships light mode only).
