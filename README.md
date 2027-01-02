<div align="center">

# Gunshot Lab

**Gunshots, explosions and passing bullets that are computed, not recorded.**

[Try it](https://breinsp.github.io/gunshots/) · [Quick start](#quick-start) · [How it works](docs/how-it-works.md)

<img src="docs/images/gunshot-lab.png" alt="The Gunshot Lab page: sliders for cartridge and gun on the left; on the right the buttons to play, compare and download, the wave of a rifle shot and a picture of how loud each pitch is over time" width="900">

</div>

Gunshot Lab has no samples. Give it a caliber, a bullet, a load of powder and a barrel, and it works
out how fast the bullet leaves, what pressure is left behind it, what blast and roar that makes, what
the air, the ground and the surroundings do to it, and what an ear makes of something that loud.

It is plain JavaScript without dependencies, runs in the browser and on the command line, and is free
to use for anything.

> [!NOTE]
> **This repository was built by Claude**, Anthropic's AI model, under the direction of
> [breinsp](https://github.com/breinsp). That covers the code, the tests and the documentation.
> Expect mistakes, and check anything you want to rely on.

## Try it

**[▶ Open it in your browser](https://breinsp.github.io/gunshots/)**. Some places to start:

| | |
|---|---|
| [Assault rifle](https://breinsp.github.io/gunshots/#kind=gun&from=Assault+rifle%2C+7.62%C3%9739) | At one's own cheek, in a camp |
| [The same one, 300 m away](https://breinsp.github.io/gunshots/#kind=gun&from=Assault+rifle%2C+7.62%C3%9739&listener=other&distance=300&close=0.8&yard=9&walls=2&nearest=60&hard=0.3&rough=0.6&open=900&hills=8) | In a valley |
| [Silenced submachine gun](https://breinsp.github.io/gunshots/#kind=gun&from=Submachine+gun%2C+9+mm%2C+silenced) | 124 dB at the ear instead of 152 |
| [Pistol indoors](https://breinsp.github.io/gunshots/#kind=gun&from=Pistol%2C+9+mm&close=3&yard=3&walls=14&nearest=3&hard=0.8&rough=0&open=100&hills=0) | |
| [Artillery shell](https://breinsp.github.io/gunshots/#kind=explosion&from=Artillery+shell) | 60 m away |
| [Rifle bullet, close](https://breinsp.github.io/gunshots/#kind=bullet&from=Rifle%2C+close) | Passing at 1.2 m, twice as fast as sound |

## What it does

- **Guns** from their cartridge and barrel: 23 to start from, pistols to a 155 mm howitzer, with muzzle
  brake, silencer, flash, the bolt and kick when it is one's own, and what the crew hears inside a vehicle.
- **Explosions** from a firecracker to a 50 kg bomb, with splinters.
- **Explosions up close**, made by ear: a bomb, a shell, a missile, a rocket and grenades, one deep blow each.
- **Distant explosions**, 300 m to 6 km away: a bomb, shells, a rocket, a crash with its fuel, a vehicle that burns out, a
  missile high up. Each has a character of its own.
- **Shells that strike** steel or earth with no charge in them, near and far away.
- **Rockets and missiles** as they are fired, near, far away and by oneself, their motors, and the whistle of what comes down.
- **What falls**: a brick house, a wooden shed, a tree, a fence or a concrete wall, piece by piece. And a lamp bulb that breaks.
- **Passing bullets**, with their crack above the speed of sound and only a rush below it.
- **Surroundings**: a camp, a town, a forest, a valley, a room, or anything between.
- **Takes**: the same gun again, a little different each time, as real ones are.
- **Compare** two sounds, **download** them as WAV, or **share** one as a link that holds every
  setting.

A sound takes well under a second on a current computer. Everything is worked out on your own
device, and nothing is sent anywhere.

## Quick start

In the browser there is nothing to install. For files, a game's build or many variants at once, there
is a command line. You need [Node.js](https://nodejs.org) 20 or newer.

```
git clone https://github.com/breinsp/gunshots
cd gunshots
node cli.js --from "Pistol, 9 mm" --out pistol.wav
node cli.js --from "Pistol, 9 mm" --distance 200 --place Valley --out far.wav
node cli.js --from "Hand grenade" --takes 5 --out grenade.wav
node cli.js --bore 6.5 --bullet 8 --powder 2.7 --case 3 --barrel 600 --out mine.wav
```

`node cli.js --help` lists every setting, `--list` every preset and place, and `--link` takes a link
from the page.

Or use the engine directly:

```js
import {make, wav} from "./docs/engine/make.js";
import {heldTo} from "./docs/engine/settings.js";

const {sides, facts} = make(heldTo({kind: "gun", from: "Carbine, 5.56×45", barrel: 260}));
// sides: one Float32Array for each channel, 44100 samples a second
const file = wav(sides);
```

To change the page, serve the folder and open http://localhost:8000:

```
python -m http.server 8000 --directory docs
```

`npm test` runs the tests. There is nothing to build.

## How real is it?

What a cartridge and a barrel do follows from formulas for gas, blasts and shock waves. How that sounds
was fitted: some forty constants, the same for every gun, were set by computer until eight of the presets
came out as close as possible to seven studio recordings of guns. No recording, nor any part of one, is in here.

- **Muzzle velocities** of the rifles and pistols come out near the figures usually given: 720 m/s for
  a 7.62×39 rifle, 902 for a 5.56 carbine, 373 for a 9 mm pistol. The shotgun is too fast and the
  rocket launcher far too fast.
- **One's own rifles, pistols and shotgun** are 4 to 6 dB off those recordings, averaged over pitches and
  moments. Two takes of one gun are about 3 dB apart. Submachine guns and launchers are 6 to 9 dB off.
- **A silencer** takes most of the blast and the boom away, but not the bullet's own crack if that is faster than sound, nor the bolt.
  Compared with public domain footage of silenced 5.56 rifles: from 250 Hz up its pitches are within 4 dB on average. Below that, cameras hear little.
- **Cannons** go by the same formulas, stretched to a thousand times the powder. The only recording to compare with was one of an 88 mm gun
  firing blanks: how fast it falls away and how bright its crack is follow that. The rest is judgement.
- **Shots from far away** had no recordings to compare with. They follow from the near ones and the air.
- **The ear, the bolt and the echoes** are simple models.

Nothing here is suited to working out safe loads, hearing damage or anything else that matters.

## License

[BSD Zero Clause](LICENSE): do whatever you want with it, and with every sound you make with it. You
do not have to ask or to mention anyone.
