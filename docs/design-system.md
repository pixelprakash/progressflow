# ProgressFlow design system: "studio record"

One look for the teacher dashboard, student portal, phone app and project page.
Values live in [tokens.ts](../packages/shared/src/design/tokens.ts). This file explains how to
use them. If the two disagree, the code is right: fix this file.

## 1. Brand

**The idea.** ProgressFlow is the teacher's record book for art. It should feel as orderly as a
good school register and stay out of the way of the child's work.

| Principle                                                | In practice                                                                                                                                      |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| The artwork is the most colourful thing on screen        | Ink on white. Never put a tint, wash or pattern behind artwork. Never crop or stretch a piece of work in a detail view (thumbnails may crop).    |
| One accent means "you can act here, or this is selected" | `primary` for links and selection, `action` for the main button. Green, amber and red are for status and always come with a word.                |
| Criteria have names, not colours                         | Four lines in four colours overlap and exclude colour-blind readers. Label each row.                                                             |
| Growth, never rank                                       | No rank, percentile or leaderboard in any view or report. A teacher may compare with the class average. Students see their own levels, in words. |
| Three languages are equal                                | Design and check every screen in Telugu and Hindi, not only English.                                                                             |
| Say what is recorded                                     | Saved or not, synced or not, approved or not.                                                                                                    |

**Name and credit.** The name is "ProgressFlow". Credit "Department of Design, IIT Hyderabad" in
text (see README and LICENSE). Do not use the institute logo without written permission. Do not
name a funder until it is confirmed.

**Logo: the level mark.** Four rising steps, three filled and the last one open: there is always a
next step. It is drawn in code (`BrandMark` in `apps/web/src/components/Level.tsx`, inline SVG in
the project page and favicons). The same four segments show a level anywhere in the product.

**Voice.** Plain, specific, respectful of both teacher and child. Say what happened and what to do
next. "Not saved", not "Oops!". For students, talk about the work and the next step, never about
being behind.

## 2. Who it is for

Working profiles built from the project's research (a study of 70 art educators in Telangana).
They are not interview subjects; test them with real users.

| Person                      | Situation                                                                                        | What the design must do                                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| Art teacher, Classes 6 to 8 | 50+ students a period, 2 art periods a week, low-cost Android, often one-handed, poor connection | Feedback in 30 to 45 seconds a piece; one tap per criterion; never wait for the network |
| Student, 11 to 14           | Signs in with a code, often on a shared phone                                                    | Large text, one next step, plain level names, no ranking                                |
| Parent or head teacher      | Never opens the app; reads a shared report                                                       | Plain evidence of growth that needs no training                                         |

The barriers teachers named most set three rules: **documentation** (58) → always show what is
recorded; **time** (32) → one task per screen, then straight on to the next student; **unclear
criteria** (20) → show the level's description beside the score, in the same words for teacher and
student.

## 3. References: what was taken and what was left

References are inspiration only. No layout, asset, logo, typeface or colour set was copied. Notes
are from the home pages as seen in November 2026.

| Reference                          | Taken                                                                                                          | Left                                                                                                                                         |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Mood board supplied by the project | Serif headlines, quiet dashboards, generous space, thin rules, one strong colour at a time                     | Device mock-ups, 3D objects, mixed palettes                                                                                                  |
| sarvam.ai                          | A serif voice for headings over a plain sans; pill buttons; a soft warm-and-cool wash behind an opening screen | Their typefaces, colours, motion and artwork. Our wash is periwinkle to marigold, has no blur, and appears only behind greetings and sign-in |
| fundaacps.org                      | Lists divided by thin rules, which suit a work queue                                                           | Large navy fields                                                                                                                            |
| higherlifefoundation.org           | Restraint: one accent; real images carry the colour                                                            | Tight letter spacing (it harms Telugu and Hindi); loading counter                                                                            |

The first approved direction had no pills and no wash. Both were added later, when the owner asked
for a more current style in the manner of sarvam.ai.

## 4. Tokens

Web and project page read CSS variables from `tokens.css` (generated). The phone reads
`apps/mobile/src/theme.ts`, which maps the same values.

### Colour

One light theme on purpose: easier to read in a bright classroom, and one theme to test.

| Token                                      | Value                             | Use                                                    |
| ------------------------------------------ | --------------------------------- | ------------------------------------------------------ |
| `canvas`                                   | `#F5F6F8`                         | Page background (web); grouped areas (phone)           |
| `surface`                                  | `#FFFFFF`                         | Panels, tables, fields                                 |
| `sunken`                                   | `#EBEDF2`                         | Empty segments, disabled controls                      |
| `line`                                     | `#DEE1E8`                         | Dividers **only**: too faint for the edge of a control |
| `control`                                  | `#7F8696`                         | Border of anything you press or type in                |
| `ink` / `ink2` / `ink3`                    | `#14171F` / `#434956` / `#585F6E` | Text: main / secondary / supporting                    |
| `action` / `actionHover`                   | `#1B2038` / `#323A63`             | The main button                                        |
| `primary` / `primaryHover` / `primarySoft` | `#2340B0` / `#1B3290` / `#E8ECFB` | Links, selection, level mark                           |
| `onPrimary`                                | `#FFFFFF`                         | Text on `action`, `primary`, `error`                   |
| `success` / `successSoft`                  | `#17663A` / `#E4F3EA`             | Saved, approved                                        |
| `warning` / `warningSoft`                  | `#7D4E00` / `#FFF0D1`             | Waiting, needs a look                                  |
| `error` / `errorSoft`                      | `#A8231B` / `#FDE9E7`             | Failed, destructive                                    |
| `washCool` / `washWarm`                    | `#DCE4FF` / `#FFEACC`             | The opening wash                                       |
| `artwork`                                  | `#20232A`                         | Behind photographs of work                             |

Use only the pairs listed in `contrastPairs` (4.5:1 for text, 3:1 for control edges). To use a new
pair, add it to that list first so the test checks it.

### Type

| Family                           | Where                                                                         | Notes                                                                      |
| -------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Anek (Latin, Devanagari, Telugu) | All interface text on web, phone and project page (the page loads Latin only) | One design across three scripts. The phone bundles four weights per script |
| Tiro (Devanagari Hindi, Telugu)  | Page titles and large headings                                                | Regular weight only: never bold it                                         |
| Phone system font                | Fallback on the phone for characters outside the chosen script                |                                                                            |

Fonts are served from our own origin (SIL Open Font License). No third-party font requests.

| Role (px)            | Teacher web | Student portal | Phone |
| -------------------- | ----------- | -------------- | ----- |
| Page title (largest) | 40          | 36             | 28    |
| Section              | 22          | 22             | 20    |
| Body                 | 16          | 18             | 17    |
| Supporting           | 15          | 16             | 15    |
| Smallest allowed     | 14          | 16             | 14    |
| Score or total       | 32          | 28             | 24    |

- Web sizes are in `rem`; phone text follows the system font size. Never switch that off.
- Web titles scale down on small screens with `clamp()`. The project page sets its own larger
  reading sizes (body 19px).
- Line height: 1.5 for body; 1.7 for Hindi and Telugu; buttons in those scripts 1.55.
- Letter spacing may be tightened only for English headings. No all-capitals in Hindi or Telugu.

### Space, shape and depth

| Group                 | Values                                                                                                                                        |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Spacing (px)          | 4, 8, 12, 16, 24, 32, 48, 64 (`--space-1` to `--space-8`). Phone: xs 4, sm 8, md 16, lg 24, xl 32                                             |
| Radius                | `pill` buttons, chips, badges · `field` 12 inputs · `panel` 16 panels · `sheet` 24 heroes and phone sheets                                    |
| Border                | 1px divider, 1.5px control                                                                                                                    |
| Elevation             | Flat by default; panels use a 1px line. A hairline shadow under the main web button. `--shadow-overlay` is reserved for layers above the page |
| Touch target (min px) | Web 44, student 52, phone 48 (phone main buttons 56)                                                                                          |
| Motion                | 120ms press and hover, 200ms panels. All off under reduced motion                                                                             |
| Breakpoints (px)      | 600, 900, 1200. The teacher sidebar folds into a Menu button at 900; level buttons become two columns at 480                                  |
| Layers                | base 0, sticky 10, menu 20, dialog 30, toast 40                                                                                               |

## 5. Components

Only components the product uses are listed. Add to this table when you add one.

### Web (`apps/web/src/styles.css`)

| Component                     | Class or file                           | States and rules                                                                     |
| ----------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------ |
| Main button                   | `button.primary`, `.button.primary`     | Hover, focus, disabled. One per area. Label is a verb                                |
| Secondary button              | `button.secondary`, `.button.secondary` | Hover, focus, disabled                                                               |
| Large button                  | add `.big`                              | Student portal main actions (52px)                                                   |
| Link                          | `a`                                     | Underlined in running text                                                           |
| Text field, select, textarea  | `.auth`, `.field`                       | Always a visible label; `control` border; an error is a sentence with `role="alert"` |
| Sign-in code and phone fields | `.codebox`, `.phone-field`              |                                                                                      |
| Checkbox switch               | `.switch`                               | Label states the current result, for example "Markup shown"                          |
| Segmented control             | `.segmented`                            | Selection carried by `aria-pressed`                                                  |
| Filter chips                  | `.chips`, `.chip`                       | Only offer filters that match something                                              |
| Level buttons (rating)        | `.levels`, `.level`                     | Real radio inputs; the chosen level's description appears below                      |
| Badge                         | `.badge`, `.ok`, `.warn`                | Always a word, never colour alone                                                    |
| Notice                        | `.notice`, `.notice-panel`              |                                                                                      |
| Panel                         | `.panel`                                | Do not nest panels for decoration                                                    |
| Hero                          | `.hero`, `.eyebrow`                     | Greeting or overview only; one per page                                              |
| Table                         | `table` in `.table-wrap`                | Real headers; numbers right-aligned (`.num`); wide tables scroll inside the wrapper  |
| Work queue                    | `.queue`                                | "Needs you" items, each with one action                                              |
| Facts row                     | `Facts` in `bits.tsx`                   | A few figures, not a wall of tiles                                                   |
| Level mark                    | `LevelMark` in `Level.tsx`              | Decorative: always write the number or level name beside it                          |
| Growth columns                | `Growth.tsx`                            | One row per criterion, one column per piece, oldest first; text equivalent included  |
| Artwork with markup           | `AnnotatedImage.tsx`                    | Keeps the picture's proportions. Limit the frame's **width**, never its height       |
| Work card and thumbnails      | `.piece`, `.thumb`, `.thumbs`           | Thumbnails may crop                                                                  |
| Breadcrumbs                   | `.crumbs`                               |                                                                                      |
| Sidebar and student header    | `.side`, `.student-head`                | Classes grouped by grade; current page marked                                        |
| Skip link                     | `.skip`                                 | First focusable item in both shells                                                  |
| Loading                       | `Loading` in `bits.tsx`                 | Skeleton while loading; message with `role="alert"` on failure                       |
| Error screen                  | `ErrorBoundary.tsx`                     | Says what happened and offers reload. Never a blank page                             |

Confirmation of a risky action uses the browser's own confirm dialog (new student code).

### Phone (`apps/mobile/src/components`)

Always use `Text` and `TextInput` from `Type.tsx`, never the react-native ones: they pick the
Anek file for the weight and the app language.

| Component                                             | File                        | Rules                                                                                                   |
| ----------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------- |
| `Btn`                                                 | `ui.tsx`                    | `primary` (one per screen), `tonal`, `outline`, `ghost`, `danger`; `small`; pressed and disabled states |
| `CircleBtn`                                           | `ui.tsx`                    | Icon-only button for top bars and toolbars; the label is required and read aloud                        |
| `IconBtn`                                             | `ui.tsx`                    | Icon with a visible label, for tool rows                                                                |
| `Chip`, `PickerPill`, `OptionRow`                     | `ui.tsx`                    | A few choices inline; one current choice that opens a list; one choice in that list                     |
| `Segmented`                                           | `ui.tsx`                    | Two to four views of one screen. Scrolls if the words are long                                          |
| `Card`, `ListRow`, `SectionHeader`                    | `ui.tsx`                    | Lists are one card with thin dividers, not a stack of boxes                                             |
| `Stats`                                               | `ui.tsx`                    | Two to four figures in one card                                                                         |
| `Avatar`, `IconDisc`, `Badge`, `Notice`, `EmptyState` | `ui.tsx`                    | A badge always carries words                                                                            |
| `Field`                                               | `ui.tsx`                    | Visible label, focus edge, optional prefix and trailing button                                          |
| `Header`, `Hero`                                      | `ui.tsx`                    | `large` gives a serif page title. `Hero` (with the wash) is for the home screen                         |
| `ActionBar`, `TabBar`                                 | `ui.tsx`                    | Main actions docked at the bottom. Tabs: Classes, Rubric, Account                                       |
| `Sheet`                                               | `ui.tsx`                    | Bottom sheet with a serif title and a close button                                                      |
| `KindPicker`, `KindBar`                               | `KindBar.tsx`               | Prefer the picker where a row of types would push the work off screen                                   |
| `BrandMark`, `Wash`                                   | `BrandMark.tsx`, `Wash.tsx` | Wash on home and sign-in only                                                                           |
| `LevelMark`, `Growth`                                 | `Level.tsx`, `Growth.tsx`   | Same meaning as on the web                                                                              |
| Charts                                                | `charts.tsx`                | Neutral level bands, readable labels, no ranking                                                        |

The app icon, adaptive icon and splash screen are in `apps/mobile/assets`. After changing them,
run `expo prebuild --platform android` before building, and check that
`android/app/debug.keystore` is unchanged: a new key cannot update an installed app.

Alerts and destructive confirmations use the system dialog.

### Not built

The brief listed some components that no screen needs yet: tooltips, pagination, search, toasts, a
custom dialog on the web, tabs on the web, and a date picker. Do not add one without a screen that
needs it. If you do: build it from these tokens, give it keyboard support and every state, and add
it above.

## 6. Layout

- Teacher web: sidebar plus one column of content. Lead with what needs the teacher, then the data.
- Student portal: one narrow column. Greeting, one next step, my growth, my work.
- Phone: one task per screen. The main action is docked at the bottom, within thumb reach. Home
  leads with one dark focus block (what needs marking), then the classes.
- Project page: reading column with a contents list. The rubric table stacks on narrow screens.
- At 375px wide nothing scrolls sideways except inside a table wrapper or a chip row.
- The wash goes behind a greeting, a sign-in, the overview hero or the project page masthead.
  Never behind artwork, tables or forms full of data.

## 7. Accessibility

The target is WCAG 2.2 AA. **Conformance has not been verified and must not be claimed.**

Rules:

- Contrast: use the tested pairs. Never rely on colour alone.
- Keyboard: everything works without a pointer. Focus shows as a 3px `primary` outline; never
  remove it without a replacement.
- Structure: one `h1` per page, landmarks, a skip link, real tables and form controls.
- Names: every control has a visible label or an accessible name. Decorative marks are hidden
  from screen readers, and the same information is written in text.
- Targets and text meet the minimums in section 4.
- Respect reduced motion and the phone's font size.
- Set `lang` so Hindi and Telugu are shaped and spoken correctly.

| Check                                                                            | Automated?                 |
| -------------------------------------------------------------------------------- | -------------------------- |
| Approved colour pairs, type floors, CSS in step with tokens                      | Yes: `npm run test:design` |
| Every web page renders with one `h1` and no errors; artwork frame sets no height | Yes: `npm run test:web`    |
| Every string exists in all three languages                                       | Yes: `npm run test:i18n`   |
| Full automated audit (for example axe)                                           | **Not done**               |
| Keyboard-only walkthrough, 200% zoom                                             | **Not done**               |
| Screen reader: NVDA or VoiceOver on web, TalkBack on phone                       | **Not done**               |
| Testing with teachers and students                                               | **Not done**               |
| Hindi and Telugu wording read by native speakers                                 | **Not done**               |

## 8. Speed

- No UI or chart library on the web. Charts are HTML and SVG.
- Pages load on demand (`React.lazy` in `App.tsx`).
- Fonts are self-hosted and split by script, so the browser fetches only the scripts on screen.
- Images below the fold load lazily.
- Next saving to make: all three languages ship in the first download. Load each on demand.

Check the sizes that `npm run build -w @progressflow/web` prints before and after a change.
In November 2026 the first load was about 109 KB of script and 12 KB of CSS (compressed), plus
one route chunk and about 45 KB for each font file used.

## 9. Maintaining it

**Change a token**

1. Edit `packages/shared/src/design/tokens.ts`.
2. `npm run tokens`, which rewrites both `tokens.css` files. Never edit those by hand.
3. `npm run build:shared`
4. `npm run test:design`
5. Look at the web, project page and phone. Update the tables here.

**Add or change interface text.** Web and phone text goes in `packages/shared/src/i18n` in `en`,
`hi` and `te`. No hardcoded strings. The project page is English and keeps its text in `App.tsx`.

**Add a colour pair.** Add it to `contrastPairs` before using it.

**Before merging a UI change**

- [ ] `npm run typecheck`, `test:design`, `test:i18n`, `test:web`, `test:mobile`
- [ ] Looked at it at 375px and at desktop width, in English and in Telugu or Hindi
- [ ] Used it with the keyboard only
- [ ] No hardcoded colour, size or string
- [ ] New component added to section 5
