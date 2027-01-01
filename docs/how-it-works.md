# How it works

Everything happens in [`docs/engine/sound.js`](engine/sound.js), 88,200 times for every second of sound:
a shock wave rises in a hundred-thousandth of a second, and at half that rate its front would be lost.
What comes out in the end has 44,100 samples a second.

## 1. In the barrel

The powder's energy (4.17 MJ/kg) becomes hot gas, and the gas expands behind the bullet. How much of
the energy the bullet gets depends on how much room there is in the case and how much more there is
once the bullet has reached the muzzle: that is why a longer barrel is faster. A quarter of the work
is lost to friction, and a fifth of the energy heats the barrel.

This gives the muzzle velocity, and what is left: the pressure and the energy of the gas at the moment
the bullet lets go of it. The page shows both. Everything the gun sounds like follows from what is left.

## 2. At the muzzle

- **The blast wave.** The gas bursts out and pushes the air ahead of it: up at once, down through
  nothing, slowly back (a Friedlander wave). Its size follows from the power leaving the muzzle, and it
  reaches further ahead than to the rear (Fansler). A muzzle brake turns the gas sideways and back, so
  the firer gets more of it.
- **The roar.** Behind the wave the barrel empties in a jet faster than sound. That is noise, centred
  on a pitch set by how wide and how fast the jet is.
- **The flash.** The smoke still burns. Where it meets air it goes off a second time, softer and longer.
- **The boom.** The air is shoved aside: a push that starts at about 110 Hz, falls to about 50 within some
  10 ms, and is suddenly over, after 50 ms for a rifle, 20 for a pistol and 100 for a heavy rifle. It is felt more
  than heard, and from far away not at all.
  A **cannon** leaves up to five hundred times as much in its smoke as a heavy rifle. So much gas tumbles
  over itself that its boom has no pitch, or it would sound like a drum. It dies away over some 200 ms instead of ending.
  There is more between boom and crack for a tenth of a second, its gas roars for longer, and the next valley answers, too. All of this grows from nothing at the size of a .50 rifle to
  its full measure at a tank's gun, so that small guns stay as they were fitted.
- **The barrel** is a pipe closed at one end and rings for a few swings, higher than its length
  suggests, because the gas in it is hot.

An **explosion** has the wave, its height and length taken from Kinney and Graham's fit to measured
explosions, then the rumble of the fireball, and splinters: hundreds of small cracks.

A **distant explosion** is made another way, as by then wind, warm air and slopes have torn its wave into thousands of
arrivals. It is put together from layers of noise: crack, boom, the roll of the land, fire, and whatever goes off later. How
loud each layer is, at what pitch and for how long was fitted to recordings of such explosions.

A **shell that strikes** is made of the same layers: nearly all of it is the weight of what was struck, with a short crack on top.

A **building that falls** is hundreds of pieces that break, rub and land, each a short burst of noise. The heavier a piece, the
deeper, longer and louder. Recordings of demolitions show that it is not one steady rush: single pieces stand out all the time.

A **passing bullet** faster than sound drags a shock wave along that looks like an N (Whitham). Every
stone it passes throws that back, one after the other, which makes the tearing sound behind the crack.
A slower one only stirs the air.

When the gun is one's own, there is also the **bolt**, slamming back and home again at a speed that
follows from the rate of fire, and a **crackle** of the lock, the primer and gas slipping past the bullet, which
swells for some 10 ms ahead of the blast. Recordings have it, and without it a shot sounds switched on.

**From inside a vehicle** the steel keeps out all but the thump. In there the gun runs back and home again: two dull
knocks, which four steel walls throw about for a moment. Nothing rings, as nobody hears that behind the shot.

## 3. On the way

The wave weakens and lengthens. Air swallows high pitches much faster than low ones (ISO 9613-1), which
is why distant shots are dull. Beyond 60 m, wind and warm air also break the one front into many.

Then there is everything that throws the sound back. Some 60,000 echoes are placed by chance:

- close by, from the ground, the nearest walls and whatever stands around;
- far away, from land and trees, fainter with the square of the distance but more of them;
- a few clear ones from walls;
- broad ones from hills, which make a shot roll.

Each group has its own noise, because a jet roars differently in every direction, and is dulled by the
air it has crossed.

What stands around is too small to throw back long waves, so the echoes have less bass than the shot, and
leaves, dust and wind take more of the highs than air alone.

## 4. At the ear

A rifle at one's cheek is about 160 dB. No loudspeaker plays that, and no ear hears it as it is. So the
last step is a simple model of an ear:

- It shuts down before a bang and opens again behind it, within about 80 ms, or up to 200 ms behind a
  big gun. What rings on is heard far louder, next to the bang, than it really is.
- Beyond a ceiling nothing gets louder any more, only fuller. The louder it was, the further it is
  driven past that ceiling. *Fullness* moves this.
- Each pitch is heard at a place of its own. The boom of a big gun, up close, therefore flattens only
  itself: boom, body and crack (split at 250 and 1500 Hz) go through one by one. For small guns, and
  from far away, all of it goes through in one piece.
- Played at home it is far quieter than in reality, and quiet sounds lose their bass first, so some
  bass is put back.

An ear driven to its limit hears every gun as nearly the same roar. What still tells them apart is
therefore made larger than life: guns with more energy left and a wider barrel are drawn deeper than
they come out, small ones brighter. What the land throws back of a big gun is darkened, so
that it cracks once and then rolls. *This is taste, not physics.*

## With a silencer

What it takes off the blast is taken off the reach of the wave, so the wave is also shorter. The boom, the roar and what the land sends back
lose a share of those dB (`hushed...` in `FIT`). The crack a fast bullet tears along the ground is not the gun's, so it stays, and is
heard from the side as well, where the blast usually covers it. The ear need not shut, so what follows the shot is over sooner. The shares
were set by comparing with footage of silenced rifles. *They are not worked out from the baffles.*

## Fitted to recordings

The constants in `FIT` were set by comparing with recordings of a pistol, two rifles, a heavy rifle, a submachine gun,
a silenced gun and a launcher: how loud 18 half-octave bands are in 16 stretches of the first second. All guns were
fitted at once and share the same numbers, so a gun nobody recorded follows from its cartridge like the others.
The recordings were only measured. The fit shares its weak spots: a recording is squashed and clipped by its maker,
and so are these.

## Chance

Noise and echoes are drawn by a small generator that gives the same numbers for the same seed, so the
same settings always give the same samples. *Another take* moves the seed on by one.

## Speed

Most of the time goes into Fourier transforms ([`fft.js`](engine/fft.js)). Echoes are worked out in 15
groups, each only over the stretch of time where it has any. The page uses two workers, one for each
ear.

The generator was first written in Python. The JavaScript version was checked against it on 15 sounds
with the same random numbers: they matched to rounding error, 13 decimal places. Guns have been
reworked since and no longer match it.

## Sources

- K. S. Fansler and others, *A Parametric Investigation of Muzzle Blast*, Army Research Laboratory, 1993:
  size, reach and direction of a muzzle blast.
- G. F. Kinney and K. J. Graham, *Explosive Shocks in Air*, 1985: pressure and duration of an
  explosion's wave.
- G. B. Whitham, *The flow pattern of a supersonic projectile*, 1952: the shock wave of a bullet.
- ISO 9613-1: how air absorbs sound.

They were used from general knowledge of these works, not copied from them, and the constants may
differ from theirs in detail.
