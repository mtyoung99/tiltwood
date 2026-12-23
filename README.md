# Tiltwood

**Play:** https://mtyoung99.github.io/tiltwood/ (to install, use "Add to Home Screen", or in Samsung Internet "Add page to > Apps screen")

**Android app:** https://github.com/mtyoung99/tiltwood/releases/latest (download Tiltwood.apk on the phone and open it)

A wooden labyrinth for the phone. Tilt the phone to roll a steel ball along the painted line, past the holes, to the star.

## Modes
- **Boards**: 40 boards in five woods (Maple, Cherry, Oak, Walnut, Ebony). Three stars for finishing without a fall. Each wood adds something: felt and bumpers, buttons and gates, slopes, trapdoors.
- **Daily Board**: the same board for everyone each day, with a day streak.
- **Three Balls**: new boards, each a little harder, until the balls run out.
- **Bead Hunt**: 60 seconds to collect glass beads on an open board.
- **Calm**: mazes with no holes and no clock.

However you hold the phone when a board starts counts as level, and tapping the round bubble sets it again. You can also steer with a finger (drag anywhere) or the arrow keys. Three short lessons, saved games, best times, trophies, results with Copy CSV and Import, three looks, four balls, shared backgrounds, sound and music, works offline.

The name, art, boards, sounds and music are original to this game.

## How it's organised
```
index.html          page and styles
js/engine.js        the rules: ball physics, holes, every mode, making boards from a seed, the robot that proves them (no DOM; fixed steps)
js/levels.js        the 40 boards (made by tools/freeze.js)
js/tilt.js          reads the phone's motion sensor and works out the tilt from the level position
js/draw.js          canvas drawing: wood, walls, holes, the rolling ball, effects
js/app.js           screens: home, boards, setup, game loop and steering, pause, end, lessons, results, style
js/coach.js         rules text and lessons
js/settings.js      saved settings and small helpers
js/sound.js         sound effects and music (generated, no audio files)
js/backdrop.js      backgrounds shared by all the games: the same file in every app
sw.js               offline support (bump CACHE with every update)
android/            the Android app: shows the web app from inside the APK and passes on the gravity sensor
test/               node test/engine.test.js (rules, and a robot finishes every board); ui.js plays the app in a headless phone (needs Playwright, serve on :8850)
tools/              freeze.js picks the 40 boards, icons.js draws the icons
```
