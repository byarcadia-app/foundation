# Choose the app's direction

A direction is one idea of how this app looks and behaves, taken from its subject and carried through
its screens. The dev picks one of three by looking, before the first Board, and
`docs/design/direction.md` keeps the choice. An app from the Starter has that file as an open
template. For an app without one, take the shape of
[the Starter's](https://github.com/byarcadia-app/foundation/blob/main/starter/docs/design/direction.md).

Only a new app, or a change of the whole look the dev asks for, draws directions. An app that has
its look in its Boards, with the file missing or open, goes to [the last
section](#an-app-that-has-its-look).

A direction decides the introduction, the motif and the look and layouts in the right column of "What
is fixed" in [the skill](../SKILL.md). The left column holds on every screen you draw here.

## 1. Write down two things

**What is true of this app alone**, from the brief and `docs/product/message.md`:

- its **subject**: the things, tools and places the person handles, and what those things do;
- its **moment**: where they are, in what light, with which hand free, in what hurry;
- its **data**: what the app knows, in which unit, how it changes, and how it looks on a dull day.

**The usual screen of its category**, for each of the three screens of step 2: the one a rival would
ship, in one line that names what stands at the top, what a row holds and where the picture is. Look
at real rivals when you can. This is what a direction is measured against.

Done when both are written, and each line of the first names something a rival in another category
could not write.

## 2. Plan three layouts

Each direction starts from one **constraint** of the subject's world, something its things cannot help
doing, turned into **behaviour** of the screen. A paper ticket is punched once, so a used one stays in
the pile with its hole and nothing needs a "used" label. The look of the material, such as paper,
wood or enamel, is no constraint: it changes the surface and leaves the layout as it was.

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
one direction. Two directions with the same answers in a row, or one with the answers of the usual
screen, get another constraint. One exception: a usual screen that is the right one for this subject
may stay in one direction, with the reason the dev will read.

Done when every row differs between the three, and from the usual screen or has that reason.

## 3. Draw them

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

## 4. A fresh agent compares

You know what you meant, so you see it. Before the dev looks, start an agent that drew nothing, and
give it:

- the page as pictures, with every name covered, the app's and the directions';
- the usual screens of step 1, and the skill for the left column;
- the dev's overview of their finished apps, names covered too. It is private: ask the dev where it
  is, and keep its names and pictures out of the repository, issues and pull requests. With no
  overview, the agent compares the three with each other and with the usual screens, and its answer
  says so.

It returns one table: what repeats, between which screens, in ground, accent, type, layout or
introduction, whether a rival could ship each of the nine screens as it is, and what breaks the left
column of the table.

Mend every break, and a repeat between the three, or with a usual screen that has no reason to stay,
then look at the changed screens again yourself. Put the rest to the dev, beside the directions.
Where you cannot start an agent, tell the dev that nobody fresh has looked.

Done when every row is mended or stands in what the dev reads.

## 5. The dev picks

Open the page for the dev, with what the fresh agent found and is still there. Recommend one
direction, with its reason and its risk. The dev may take one, take a part from another or send all
three back. A mix that changes a layout is drawn before it is chosen.

Then write `docs/design/direction.md`: what is true of this app alone, the chosen direction with what
it decides, and each rejected one with the dev's reason in their words. Ask for a reason they did not
give, and leave it `_Open_` when there is none.

With no dev at hand, return the page, the comparison and the recommendation, and leave the file as it
is.

Done when the file holds the choice with its date. The three screens of the chosen direction are the
start of the first Boards, and the paywall and the store images take their scene from it.

## An app that has its look

The app keeps it: nothing is drawn. Fill `docs/design/direction.md` from its Boards and its design
rules, each answer with the Board it comes from. What nobody recorded, such as the rejected
directions, stays `_Open_` with the question beside it. Done when every field has a source or a
question, and the dev has read it.

## Sources

- Apple's [Branding](https://developer.apple.com/design/human-interface-guidelines/branding): how an
  app stays recognizable and still at home on iOS.
- [`taste-skill`](https://github.com/Leonxlnx/taste-skill), MIT: judging the render, and covering the
  name. Its scales and its bans are made for wide web pages: leave them there.
