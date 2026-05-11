# Willa-Game — Design Document

A cozy plant-tending game. Tagline: **"The tiniest version of The Sims, in a windowsill."**

This is a living document. Decisions captured here are ideas-we-like, not commitments — anything can be revisited.

---

## The pitch

You take care of plants on a windowsill. You water them, repot them, sell what they produce, buy new seeds, and slowly build up a little garden in one cozy window. Days pass when you say they do. A stray cat shows up. Seasons change. Little stories happen.

## The feel

- **Cozy.** Warm light, soft shapes, no stress.
- **Animated, line-drawn art.** Not pixel, not realistic.
- **The whole world is the windowsill.** That's the entire stage. It's a deliberate constraint.
- **Weather and seasons.** Sun, rain, snow, leaves falling. Each is cozy in its own way.
- **No timers, no fail-states pushed at the player.** The game respects how slowly you want to play.

## Core loop

1. Wake up — a new day begins.
2. Look at your plants. See what needs what (water, nutrients, repotting, harvesting).
3. Tend them, in whatever order you want, at whatever pace.
4. Sell produce / plants / seeds.
5. Buy new seeds, decorations, tools, upgrades.
6. When you're done, sleep. Plants grow overnight. Next day.

The order doesn't matter. The speed doesn't matter. The day ends when you decide.

## Time

- **Day-based, not real-time.** A day is a unit, not a clock.
- **Plants grow visibly when watered** — a little, in real time, while you watch.
- **Sleep skips ahead.** Plants do the bulk of their growing overnight.
- **Seasons change with in-game progress**, not the real-world calendar. You shouldn't be stuck in snow because it's January.

## Plants

- Anything you could sell something from: vegetables, fruit, herbs, flowers, maybe weirder stuff later.
- Two ways to make money:
  - **Sell the produce** (a tomato, a flower).
  - **Sell the whole plant** (gardening-store style).
- **Seeds are sellable too** — slower to produce, different economy.
- **Plants have visible needs.** Droopy = thirsty. Brown spots = something else. **No sad faces, no tooltips telling you what's wrong.** The game trusts you to look.
- Plants can outgrow their pot → repot, or harvest.
- Plants can get hurt and need different kinds of care.
- Plant variety unlocks gradually as you play.

## The cat

- A real character, not a tooltip.
- **Friend AND foe.** Sometimes it sits in a sunbeam and it's lovely. Sometimes it eats a plant.
- **Doesn't talk.** Body language only.
- **May draw attention to problems** — sits next to a sick plant and looks at it. Ambient hint system.
- **Probably not yours.** Could be a friend's cat you're sitting. Could be a stray. The cat has its own arc.
- Open question: nothing in the game dies, including the cat. ("It cannot die.") Confirm tonal commitment to no-death.

## The market

- **Selling is abstract.** You hit "sell" and stuff sells. No simulated customers. No haggling.
- **Buying seeds is a real place.** A seed shop with personality — maybe a "seed district," maybe weird vendors with strange unlabeled seeds. This is where flavor lives.
- Open question: do you *visit* the seed shop, or does someone come to your window?

## Decorations

- **Pure vibes.** No stat bonuses. They exist because they're pretty.
- Trinkets, ornaments, little things that make the windowsill yours.

## Upgrades & tools

- Different foods / fertilizers / chemicals.
- Spray bottle (cat deterrent).
- Sprinkler? Bigger pots? Better tools that change *how* you tend, not *whether* you tend.
- Decorations (above).
- New plant types.

## Weather & seasons

- Sun, rain, snow, leaves falling.
- Affects how plants behave (rain waters them? sun helps them grow? snow slows them?).
- Mostly aesthetic — the cozy varies by season.

## Story

- **No story up front.** You just start playing.
- **Story emerges.** Little things start happening — the cat shows up; a friend leaves a note; a strange seed arrives.
- **Randomized arcs.** Different playthroughs surface different events. Your first choices ripple. Replaying is a *different* game, not the same game faster.
- Open question: how loose is the randomization?
  - Curated: a handful of hand-written arcs, you get a couple per playthrough.
  - Emergent: little events sprinkled in, the "story" is just what you remember.

## Progression & introducing complexity

- Start simple. A pot, a seed, water it.
- New mechanics enter the game *as the player has time for them* — the cat shows up after the basics feel solid; nutrients come later; weather variety later.
- Each new thing should feel like a small surprise, not a tutorial pop-up.

## What's deliberately NOT in the game

- Timers that punish slow play.
- Tooltips telling you what plants need.
- A real-time clock.
- Customers, haggling, market simulation.
- A big map. The windowsill is the whole world.

## Open questions

These are real decisions we haven't made yet:

1. **Death.** Can a plant actually die from neglect? Or just look very sad until you fix it?
2. **Seed shop:** visit it, or it comes to you?
3. **Story randomization:** curated arcs vs. emergent events.
4. **The cat:** one cat per playthrough, or multiple over time?
5. **Hints:** how forgiving is the diagnose-by-looking system? Could a fly buzzing near a plant mean pests? A puddle under a pot mean drainage? Or is that too hard?
6. **What else lives on the windowsill?** A teacup. A book. A snail after rain. A bird outside the glass. The world is tiny, so every object matters a lot.
7. **Leaving the windowsill.** Ever, or no? If yes, the seed shop is probably the only exception.

---

## What we know we're building, in priority order

This isn't a roadmap — it's the rough mental sequence.

1. **A windowsill with one pot, one seed, water it, watch it grow.** The tiniest playable thing.
2. **Plants have visible needs.** Droopy when thirsty.
3. **Multiple plants. Day/sleep cycle.**
4. **Harvest → sell → buy more seeds.** The economic loop.
5. **A second plant variety.** Variety + unlocking.
6. **The cat.** First "story" element.
7. **Decorations.** Vibes pass.
8. **Weather + seasons.**
9. **Seed shop as a real place.**
10. **Story arcs / randomized events.**
