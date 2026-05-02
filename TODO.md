# BetPop Redesign TODO

## Task 1: Add New Games to Listing
- [x] Crash game - already exists at games/crash.html
- [x] Duels game - already exists at games/duels.html
- [x] Crates game - already exists at games/crates.html
- [x] Add Crash, Duels, Crates to games.html listing

## Task 2: Humanize CSS (style.css)
- [x] Remove uniform CSS variables
- [x] Replace perfect gradients with natural/imperfect ones
- [x] Add more varied, organic spacing
- [x] Remove generic animations
- [x] Make typography more varied
- [x] Add hand-crafted aesthetic to buttons/cards

## Task 3: Update Game Files with Human-Made Aesthetic
- [ ] Update crash.html - remove inline styles, add unique look
- [ ] Update duels.html - remove inline styles, add unique look
- [ ] Update crates.html - remove inline styles, add unique look
- [ ] Update other game files as needed

## Task 4: Verify All Games Work
- [ ] Test games load correctly
- [ ] Ensure all links work

## Task 5: Setup Supabase Backend
- [x] Create Supabase client configuration (assets/js/supabase.js)
- [x] Update app.js to use Supabase for user data and game history
- [x] Add error handling when Supabase is unavailable
- [x] Block site access with friendly error when Supabase is down
