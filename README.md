# Chain Collapse

Drop two-tone shards down a well. Four of one hue, touching by the edge, cave in. If the fall sets up another four, that is a chain, and chains pay more.

The live game is at [chaincollapse.grok.me](https://chaincollapse.grok.me/).

![A run in progress, brick well, next shards on the left](docs/play.png)

## How to play

Shards fall on their own. Line up four of cyan, rose, amber, or violet.

- Left and right arrows slide. Down is a soft drop.
- Up or X turns clockwise. Z turns the other way.
- Space drops the shard.
- On a phone, swipe to slide, tap to turn, swipe down to drop.
- P or Escape pauses.

A heavy shard has a gold ring. It falls faster, and a match that includes one pays extra.

The well gives you two way backs when it seals. After those, one Last Chance clears the top half. Then the run is over.

Arcade is the plain game. Career keeps a player level, gold, and a shop on this browser. Each day has a small twist (more wilds, double gold, heavy rain, or a slower start), and yesterday’s score is there to beat. In career, V spends a wipeout and R spends a raze, if you have one banked.

## Run it

Open `index.html`, or serve the folder:

```
python3 -m http.server
```

Progress is stored in the browser. Names you submit for the ranks board stay on this machine. The shared board on the live site is hosted with the game and is not part of this copy.

## Layout

```
index.html          page
css/game.css        layout and the well chrome
js/                 rules, career, the sim, canvas, sound, saves
assets/             poster, wide banner, favicon
docs/play.png       the shot above
tests/rules.js      the match and gravity checks
```

`node tests/rules.js` runs the checks.

## Licence

MIT. Copyright 2026 Josh.
