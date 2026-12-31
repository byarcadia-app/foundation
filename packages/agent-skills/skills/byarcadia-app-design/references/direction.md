# Choose the app's direction

A direction is one idea of how this app looks and behaves, taken from its subject and carried through
its screens. The dev picks one of three by looking, before the first Board, and
`docs/design/direction.md` keeps the choice. An app from the Starter has that file as an open
template. For an app without one, take the shape of
[the Starter's](https://github.com/byarcadia-app/foundation/blob/main/starter/docs/design/direction.md).

Only a new app, or a change of the whole look the dev asks for, draws directions. An app that has
its look in its Boards, with the file missing or open, goes to [An app that
has its look](#an-app-that-has-its-look).

A direction decides the introduction, the motif and the look and layouts in the right column of "What
is fixed" in [the skill](../SKILL.md). The left column holds on every screen you draw here.

## 1. Write down what is true of this app alone

From the brief and `docs/product/message.md`:

- its **subject**: the things, tools and places the person handles, and what those things do;
- its **moment**: where they are, in what light, with which hand free, in what hurry;
- its **data**: what the app knows, in which unit, how it changes, and how it looks on a dull day.

Done when each line names something an app in another category could not write.

## 2. Look at the rivals

A rival does the same job for the person. The idea that comes to mind first came to a rival too, so
look before you plan. Apple's search needs no key:

```sh
curl -sG https://itunes.apple.com/search -d entity=software -d limit=25 -d country=<cc> --data-urlencode "term=<words>"
```

1. Search the store of the app's first country, with two or three terms a person would type for the
   job.
2. Pick six to nine rivals by what each `description` says the app does. The number of ratings picks
   the famous neighbours instead, such as recipe apps for one that times a dough. With fewer
   than six, take those there are.
3. Save the `description` and the `screenshotUrls` of each to a temporary folder, and open every
   picture. The last part of an address is its size, such as `320x480bb`: ask for `600x1300bb`. The
   pictures belong to their makers and stay in that folder: no repository, issue, pull request or
   published page holds one.

Then write down, each with the rival and the number of the picture it comes from:

- **the usual screen**, for each of the three screens of step 3: what stands at the top, what a row
  holds, where the picture is. A store image is an advertisement and leaves screens out: one that no
  picture shows is "not seen", and stays so;
- **what is taken**: the ideas and the promises, with every rival that has each, and whether a
  picture shows it or only the description says it;
- **the strongest look**: the one rival a person would know again, and by what.

With no network, write the usual screens from memory, and say so at the top of the page of step 4:
this step is then done, and no idea counts as free of rivals.

Done when every picture was opened, and each line cites one, cites a description or says "not seen".

## 3. Plan three layouts

Each direction starts from one **constraint** of the subject's world, something its things cannot help
doing, turned into **behaviour** of the screen. A paper ticket is punched once, so a used one stays in
the pile with its hole and nothing needs a "used" label. The look of the material, such as paper,
wood or enamel, is no constraint: it changes the surface and leaves the layout as it was.

Hold each idea against what is taken. One a rival has gives way to another constraint, or stays with
the reason it is still the right one here, which the dev will read. What the brief asks for, such as
a search, the app has in every direction: that alone is no reason to build one on it.

Fill this table before you draw, one per direction:

| screen                             | what is largest | how the content runs | what one item is | at the largest text |
| ---------------------------------- | --------------- | -------------------- | ---------------- | ------------------- |
| the main screen                    |                 |                      |                  |                     |
| the most ordinary list             |                 |                      |                  |                     |
| the first page of the introduction |                 |                      |                  |                     |

The most ordinary list is the one that would look the same in any app, such as a history or all the
items. It is where a direction usually gets lost, so the constraint shapes its rows too: their
height, their order, the space between them or what stands beside them says something about the data.

The first page of the introduction says what the app is. The constraint decides where its picture and
its words stand and which comes first, and the picture may be the whole page. The button stays pinned.

**The largest text** is where a bold layout breaks: narrow columns, words set sideways and blocks as
tall as an hour have no room to grow. The last column says what gives way there, such as columns that
become one, and how the idea still shows. A layout with no answer is not one yet.

Then compare the three tables row by row, the last column aside. Three palettes over one layout are
one direction, and so is one idea turned on its side, such as a line of time that runs down in one
and across in the other. Two directions with the same answers in a row, or one with the answers of
the usual screen, get another constraint. One exception: a usual screen that is the right one for
this subject may stay in one direction, with the reason the dev will read. A usual screen "not seen"
is compared with nothing.

Done when every row differs between the three, and from each usual screen that was seen, or has that
reason, and every idea a rival has carries its own.

## 4. Draw them

One local HTML page in a temporary folder, with a part for each direction: its name, the constraint
and the behaviour in two sentences, its ground, accent, type and motif, then its three screens, each
in light and in dark, at the size of an iPhone.

- **The data is one the app can really have**: one person, one day, the same in all three, so only
  the look differs. The list is long enough to scroll, and holds a dull item and an awkward one, such
  as a long name.
- **The type** is one iOS has, or one whose licence lets the app ship it.
- **Dark is drawn, not inverted**: the idea has to hold in it too.
- **The main screen and the list stand once more at the largest text size** of iOS, body text at
  53 pt, in light alone.

Look at the page as a picture, and judge the render instead of the plan:

1. Glance: the largest thing answers the question the person came with.
2. Take the colour, the type and the drawings away in your mind: the three still differ, on each
   screen.
3. Hold each screen against the left column of the table, and the rules of the skill behind it. A
   bold layout breaks them in small places: a clock and a battery that vanish over a picture, a level
   that hardly parts from its ground, a bar whose length disagrees with its label, text under 11 pt,
   words that touch, a title away from its native place, a shape on a work screen that says nothing.

Done when all twenty-four screens pass the three.

## 5. A fresh agent compares

You know what you meant, so you see it. Before the dev looks, start an agent that drew nothing, and
give it:

- the page as pictures, with the app's name and the directions' covered;
- the rivals' pictures and descriptions, what you wrote down in step 2, and the skill for the left
  column;
- the dev's overview of their finished apps, names covered too. It is private: ask the dev where it
  is, and keep its names and pictures out of the repository, issues and pull requests. With no
  overview, the agent compares the three with each other and with the rivals, and its answer says
  so.

It returns two tables, and every line of your notes on the rivals that a picture or a description
contradicts. One table says what repeats, between the three and with the usual screens, in ground,
accent, type, layout or introduction, and what breaks the left column of the table. The other names,
for each of the nine screens, the closest rival, its picture, and in what it is close: idea, layout,
type or colour. Under it stands the direction closest to a rival as a whole.

Mend every break, and a repeat between the three, or with a usual screen that has no reason to stay,
and correct those notes. Then the same agent looks once more at the changed screens: a mend can
bring one closer to a rival. Put the rest to the dev, beside the directions. Where you cannot start
an agent, tell the dev that nobody fresh has looked.

Done when every row is mended or stands in what the dev reads.

## 6. The dev picks

Add to the page what the fresh agent found and is still there, and the rivals: the name of each,
what is taken, and the usual screens with their pictures cited. Beside each direction stands what a
rival already has of it, which rival, and why it stays.

Then open it for the dev, and recommend one direction, with its reason and its risk. When it is the
one closest to a rival, say so and why it still wins. The dev may take one, take a part from another
or send all three back. A mix that changes a layout is drawn before it is chosen.

Then write `docs/design/direction.md`: what is true of this app alone, the usual screen, the chosen
direction with what it decides and what a rival already has of it, and each rejected one with the
dev's reason in their words. Ask for a reason they did not give, and leave it `_Open_` when there is
none.

With no dev at hand, return the page with the recommendation on it, and leave the file as it is.

Done when the file holds the choice with its date. The three screens of the chosen direction are the
start of the first Boards, and the paywall and the store images take their scene from it.

## An app that has its look

The app keeps it: nothing is drawn. Fill `docs/design/direction.md` from its Boards and its design
rules, each answer with the Board it comes from. What nobody recorded, such as the rejected
directions, stays `_Open_` with the question beside it. Done when every field has a source or a
question, and the dev has read it.

## A craft skill that is not synced

The skills are those under "Craft" in [the skill](../SKILL.md#craft). Where one is not synced, read it
at the commit the Package pins, since a later one may have dropped it.
`<ref>` is the `ref` of the `emilkowalski/skills` entry in
`node_modules/@byarcadia-app/agent-skills/package.json`, or, with no app yet, in
[the same file of Foundation](https://github.com/byarcadia-app/foundation/blob/main/packages/agent-skills/package.json):

```sh
gh api -H "Accept: application/vnd.github.raw" "repos/emilkowalski/skills/contents/skills/<skill>/SKILL.md?ref=<ref>"
```

## Sources

- Apple's [Branding](https://developer.apple.com/design/human-interface-guidelines/branding): how an
  app stays recognizable and still at home on iOS.
- [`taste-skill`](https://github.com/Leonxlnx/taste-skill), MIT: judging the render, and covering the
  name. Its scales and its bans are made for wide web pages: leave them there.
