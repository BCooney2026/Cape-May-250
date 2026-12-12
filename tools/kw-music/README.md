# Key West live music updater

**What it does:** every 4 hours, all year, GitHub Actions runs `update.mjs`. It pulls the
current Key West lineups and writes `data/kw-music.json`. The "Who's Playing in Key West"
section at the top of `key_west.html` reads that file and shows:

- **The Move:** a suggested 3-stop crawl for the selected day (best sets first, different
  venues, at least 90 minutes apart, from noon on).
- **Favorites Radar:** the next posted date for each favorite and "one to chase" name.
- **Full Lineup:** every venue for the day, best venues first.

## Sources
| Source | What it covers |
|---|---|
| keyslivemusictonight.com feed (Live Music Tonight) | Published JSON feed, one call per day for 30 days. The big one for bars that block bots: Sloppy Joe's, Hog's Breath, Durty Harry's (Durtbags), Rick's, Sunset Tiki at the Galleon. Slots it marks as "weekly pattern" show the note "Usual weekly slot, not confirmed". Credit: Live Music Tonight |
| rockkeywest.com | About 4 weeks of listings (schema.org data): La Te Da, Key West EmPOURium, Havana Cabana, Doc's on Duval, Irish Kevin's |
| songkick.com Key West metro (2 pages) | Ticketed concerts: Key West Theater, Coffee Butler Amphitheater, The Studios of Key West, San Carlos |
| allevents.in Key West live music (2 pages) | Special events and NYE parties. Many have no start time; they show "Time TBA" and are dropped when another source has the same show with a time |
| thekeywesttheater.com | Every Key West Theater and Back Stage Listening Room show, months ahead |
| oceankey.com/calendar | Sunset Pier music straight from Ocean Key |
| hogfishbar.com/events | Hogfish's own lineup (minutes from Beach House) |
| livemusiceveryday.com calendar feed | Island-wide calendar (40 to 70 shows a day), about 45 days ahead; Key West and Stock Island only. Also covers Hog's Breath, whose own site blocks bots |
| schoonerwharf.com/entertainment.htm | Schooner Wharf's monthly calendar (Joe the Show Mondays, Nick Brownell, Tony Baltimore) |
| keywesttourist.com/live-music | About 30 bars, roughly 9 days ahead (Green Parrot, Smokin' Tuna, Rick's, Sloppy Joe's, Hank's, Irish Kevin's, Durty Harry's, Blue Heaven, Sunset Pier...) |
| cliffcody.com/tour | Cliff Cody's posted gigs (Key West only) |
| zachlovering.com schedule file | Zach Lovering's week-by-week gigs (solo and Tequila Time Machine) |
| davemininberg.com/upcoming | Dave Mininberg's posted shows (Key West only) |
| joetheshow.com calendar feed | Every posted Joe the Show gig |
| irishkevins.com calendar feed | Irish Kevin's stage, further ahead |
| scottkirby.com calendar feed | Scott Kirby's Key West dates only |

**The Durtbags' website calendar is set to private** (it won't display for anyone), so they come from the bar listings. If they make it public, add it under CALENDAR_FEEDS.

**Green Parrot (Dec 2026):** the bar's calendar widget moved its bookings behind a private,
token-protected service, so the direct feed was removed. Green Parrot now comes from Live Music
Tonight, LiveMusicEveryDay and KeyWestTourist (about 45 days ahead instead of 3+ months).

**Not used, on purpose:** Bandsintown (Cloudflare blocks bots), Sloppy Joe's own Timely calendar and
Hank's own widget (private APIs; both bars come in through Live Music Tonight instead), the Durtbags'
Google Calendar (Google's robots.txt disallows the public feed), weekly-residency pages with no dates
(Rams Head, Mangoes, Island Dogs, Bull & Whistle: too easy to go stale).
 Schooner Wharf, Smokin' Tuna, Hog's Breath, Sloppy Joe's, General
Horseplay and Luffkid's site block automated visitors, and this updater respects that rather than
disguising itself. Facebook and Instagram can't be read automatically either. Their gigs still
appear whenever one of the sources above lists them.

## Happy hours
Every run also pulls KeyWestTourist's happy hour list (keywesttourist.com/happy-hour-bars, about
70 bars) into `happyHours` in the same JSON, turning text like "4:00 - 7:00 pm (Monday - Thursday)"
into day/time windows. `HH_PICKS` in `update.mjs` stars the crew's picks and fixes known errors
(Green Parrot: Mon and Tue only); `HH_EXTRA` adds verified ones the list is missing (Smokin' Tuna).
If the list fails, last run's copy is kept and the lineups are untouched. The page shows a Happy
Hour Radar (on now, starting soon) and tags any set with a happy hour running at that bar.

## Adding a calendar someone shares with you
If a performer or bar sends a Google Calendar link, add one line to `CALENDAR_FEEDS` in
`update.mjs`. For a Google Calendar, the feed address is:
`https://calendar.google.com/calendar/ical/<calendar id>/public/basic.ics`

## Screenshot lineups
For acts that only post on Facebook or Instagram (Raven/Schooner Wharf, Hog's Breath, Nick Brownell,
the Durtbags), Brian uploads a screenshot and the lineup is typed into
`data/kw-music-manual.json`. The updater merges it every run; past dates drop off on their own.

## Favorites Radar
- **Your Favorites** (star): Raven, Joe the Show, Nick Brownell, Zach Lovering, Adam Lufkin
  (Luffkid), Dave Mininberg, John Bartus, Tony Baltimore.
## The verification rule (non-negotiable)

Caffeine Carl was recommended on this page months after he passed away. Never again:

1. Before adding anyone to FAVORITES, ISLAND_TOP or CHASE, confirm they are alive and playing
   Key West this month (Google their name plus "Key West" and the current year), and set `checked`.
2. If they've moved, retired or play elsewhere, give them a `status` note. The Radar shows it in
   orange instead of "nothing posted yet".
3. The bot flags anyone with no Key West gigs for 3 weeks, or not re-verified in 4 months, in
   orange on the Radar, and prints "VERIFY THESE NAMES" in the run log. Treat that as a to-do.

- **Island's Most Popular** (trophy): The Durtbags, Cliff Cody, Nick Norman. (Caffeine Carl held a spot until he passed away in July 2026.) Picked from the
  Bubbas (Key West People's Choice Awards), the Key West Music Awards (Iggys) and the TripAdvisor
  Key West forum, Nov 2026. Revisit each summer after the Bubbas.
- **Worth Chasing**: Scott Kirby, Nick Norman, Joal Rush, Drew Bear.

## Changing things
All settings are at the top of `update.mjs`:
- `FAVORITES` and `CHASE`: names to boost (favorites get a star).
- `ISLAND_TOP`: the island's most popular acts (edit after each year's awards).
- `CALENDAR_FEEDS`: shared calendar links to pull.
- `VENUE_ALIASES`: when two sources spell a bar differently, map both to one name.
- `VENUES`: venue weights and the one-line reason shown on the card.
- `SOURCES`: add another WordPress "The Events Calendar" site by copying a `tribe` line.

## Running it by hand
GitHub > Actions > "Key West live music (every 4 hours)" > Run workflow.

## Costs
None. GitHub Actions is free for public repositories. Each run takes under a minute.
