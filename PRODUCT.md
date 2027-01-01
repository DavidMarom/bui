# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Any web developer who works with React and Tailwind. They browse the catalog, try a component, and take the ones they want into their own project. Pages must make sense to someone who has never heard of BUI.

## Product Purpose

BUI is a Storybook-like catalog of UI components. Developers can try a component, see its code, and take it into their project.

## Positioning

Playful, physical motion is the main reason to choose BUI over other component libraries. Components move with character, like the jelly radio group, and still work as normal controls.

Live controls for every property and one self-contained file per component support that. They are not the main claim.

## Operating Context

- Developers judge a component on its page, by changing its properties and watching it respond, before they take its code.
- The code then lives in the developer's own React and Tailwind project, next to components that BUI did not make. Component files have distinctive names so that an install does not overwrite those.

## Capabilities and Constraints

- The home page is full width, with a top bar and no sidebar. Its opening panel is built from BUI components that set the color, speed and shine of each other, and every component can be tried in a tile below.
- Each component has a page with live examples, a Properties panel, a props list and source code.
- The Properties panel must let the visitor set every property a component has, with a control that fits its type.
- Developers can download or copy a component as one self-contained `.tsx` file, or add it with a shadcn CLI command. BUI is not an npm package.
- The site and its components are light mode only.
- The catalog has twenty components: the bubble button, which pops when clicked and blows itself up again, the jelly radio group, the jelly checkbox group, the Sketch card, with a hand-drawn border that wobbles and sentences that are pushed along as the cursor passes, the Sketch text area, which does the same to any content and has an optional border, the jelly switch, whose jelly leaps across the track and splashes, the Sketch slider, a bead on a string that bends and twangs, the bubble tooltip, a soap bubble that grows out of its button and pops, the jelly tabs, whose jelly stretches from tab to tab, the Sketch input, a text field whose border bounces under each letter, the jelly progress, jelly that surges through a tube, the Sketch accordion, whose lines swing when an item drops open, the bubble dialog, a big soap bubble that bursts when it closes, the Sketch table, whose rows whip to their new places when a column is sorted and pluck the lines they cross, the jelly select, whose jelly slides to the option you point at, the bubble toast, messages that float up, bump each other and burst, the bubble menu, whose wall bulges beside the active item, the Sketch notepad, a textarea whose ruled lines twang under each letter, the jelly pagination, whose numbers rush through the jelly, and the jelly date picker, whose jelly leaps from day to day and shoves the numbers on its way.

## Brand Commitments

- Name: BUI, short for Bubble UI. Page titles and search results use "Bubble UI", to match the logo and the address.
- The catalog itself is grey. The colors inside component demos are separate, and so are the fields behind the demos on the home page.
- The catalog's typeface is Playpen Sans, whose pen-like strokes match the hand-drawn outlines of the components. Code and property names stay in Geist Mono.
- Open: the rest of the visual identity.

## Evidence on Hand

- Live site: https://www.bubble-ui.com
- Working component demos: `src/registry/`.
- The logo is `src/app/bubble-ui-logo.png`, supplied by David.
- No testimonials, usage numbers or customers exist yet. Do not invent any.

## Product Principles

- Motion with character is the point of a new component, not a finish added at the end.
- A playful component must still do its job as a normal, accessible control.
- Developers can try everything before they take it.
- The code a developer takes is theirs: one file that does not depend on BUI.

## Accessibility & Inclusion

- Every component must meet WCAG 2.2 AA: keyboard use, screen reader labels, contrast, and a calm version for people who turn animations off.
- The jelly radio group uses native radio inputs and has a reduced-motion version. It was checked against WCAG 2.2 AA on 2026-12-29 with axe and browser tests. It has not been tried with a real screen reader yet.
- The jelly checkbox group uses native checkbox inputs and has a reduced-motion version. It was checked on 2026-12-29 with axe and browser tests, not with a real screen reader.
- The bubble button is a native button and has a reduced-motion version. It was checked on 2026-12-29 with axe and browser tests, not with a real screen reader.
- The jelly switch (a native checkbox with the switch role), the Sketch slider (a native range input) and the bubble tooltip (opens with hover, keyboard focus or a tap, and closes with Escape) have reduced-motion versions. They were checked on 2026-12-31 with axe and browser tests, not with a real screen reader.
- The jelly tabs (the ARIA tabs pattern), the Sketch input (a native input), the jelly progress (the progressbar role), the Sketch accordion (buttons in headings) and the bubble dialog (a native modal dialog) have reduced-motion versions. They were checked on 2027-01-01 with axe and browser tests, not with a real screen reader.
- The Sketch table is a native table with sort buttons in its headers. It has a reduced-motion version. It was checked on 2027-01-01 with axe and browser tests, not with a real screen reader.
- The jelly select (the ARIA select-only combobox pattern, with a native select for forms), the bubble toast (text goes to live regions, and the time stops on hover and keyboard focus), the bubble menu (the ARIA menu button pattern), the Sketch notepad (a native textarea) and the jelly pagination (buttons in a nav) have reduced-motion versions. They were checked on 2027-01-01 with axe and browser tests, not with a real screen reader.
- The jelly date picker (a combobox that opens a dialog with an ARIA grid, with a native date input for forms) has a reduced-motion version. It was checked on 2027-01-01 with axe and browser tests, not with a real screen reader.
