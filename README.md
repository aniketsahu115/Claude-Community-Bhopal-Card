# Claude Community: Attendee Card

A static website where attendees add their photo and name and download an
"I'm attending" card to post before a Claude Community event.

- **6 event types**, using the official kit icons: Event/Meetup, Workshop, Build Day, Impact Lab, Conversation, City
- **4 sizes:** Landscape 1200×630 (LinkedIn, X), Portrait 1080×1350 (feed), Story 1080×1920, Square 1080×1080
- **Private:** everything renders in the browser, so photos are never uploaded

## Brand rules followed
- Only `#D97757` terracotta, `#141413` ink and `#FAF9F5` cream.
- Anthropic Serif Display Light for the headline, city and name. Anthropic Sans Display Semibold, letter-spaced caps, for the labels.
- The Claude spark logo comes before "CLAUDE COMMUNITY" (on the card and the badge). It is copied unchanged from the kit (`js/spark.js`).
- Event icons are cut at load time from the official city plates in `assets/plates/` (`js/icons.js`), never redrawn.
- The wording is always "Claude Community". A co-host shows as `Claude Community x Partner`.
- The Build Day label is plain "BUILD DAY". A model or version goes in the Subtitle field.
- The photo is black and white by default, like the Speaker Spotlight template. Attendees can turn this off.

## Run locally
The page must be served over http, not opened as a file:
```
cd attendee-card
ruby -run -e httpd . -p 8765     # or: python3 -m http.server 8765
```
Then open http://localhost:8765

## Deploy
Upload the `attendee-card/` folder as-is to GitHub Pages, Netlify or Vercel. There is no build step.

## Prefilled links for each event (for hosts)
Open the site, fill in the Event section, then copy the link from
**"For hosts: create a prefilled link"**. Put it in your Luma description or
confirmation email. Attendees who open it see the event details locked in, so
they only add a photo and name.

URL parameters: `type` (meetup, workshop, build-day, impact-lab,
conversation, city), `city`, `title`, `sub`, `date`, `venue`, `partner`,
`luma`, plus `size` (landscape, portrait, story, square). Add `lock=0` to let
attendees edit the event fields.

Example:
```
/?type=build-day&city=Bengaluru&title=Claude%20Build%20Day&sub=Fable%205.1&date=Sat%2C%20Jan%2017&luma=https%3A%2F%2Fluma.com%2Fxxxx
```

## Host card
`host.html` makes an "I'm hosting" card with a HOST badge. It asks for a host
code first, and stays open until the browser tab is closed. Only the SHA-256
hash of the code is in `js/host.js`. To change the code, replace `CODE_HASH`
with the output of `printf %s 'new-code' | shasum -a 256`.

The check runs in the browser, so it keeps visitors out but is not real
security. Do not put private information on this page.

## Files
- `host.html`, `js/host.js`: the host page and its code check
- `js/render.js`: draws the card on a canvas
- `js/layouts.js`: position and size values for each format
- `js/events.js`: event types and brand colours
- `js/platforms.js`: social platforms for the handle, and how it is printed
- `js/icons.js`: extracts the icons from the plates
- `js/app.js`: form, photo drag and zoom, downloads, sharing, links

## Note on fonts
The Anthropic fonts in `assets/fonts/` come from the Event Kit, which marks
them as not redistributable. Make sure you have permission before hosting this
site publicly.
