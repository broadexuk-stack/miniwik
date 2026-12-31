# miniwik

A wiki that runs from a folder (e.g. a USB stick) by opening `index.html` directly over `file://`. The whole app is `index.html`: CSS, `WikiParser`, then the app code. There is no build step, server, package.json or dependency, and it should stay that way.

## Commands

- Run the tests: `node --test` (from the repo root)
- Run the app: open `index.html` in Chrome or Edge

The tests cover the parser, the page and index file formats, folder matching, drafts, table sorting, page colours, and the shipped pages. They don't cover the UI or saving: check those in a browser.

## Constraints

- **It must work over `file://`.** `fetch` and ES modules don't. Pages load by `<script>` tag (`loadViaScript`), or through the folder handle once one is connected (`loadViaHandle`).
- **It must work offline.** No CDNs, web fonts or remote assets.
- **Two save paths.** Chrome and Edge write to the folder through `showDirectoryPicker` and auto-save. Other browsers download the changed files (`downloadAll`). Changes to saving need to handle both.
- **Read-only mode.** Anything that changes the wiki must do nothing, and its button must be hidden, when `READ_ONLY` is set.
- **Dark mode.** Use the named colours at the top of the CSS, never fixed ones. A new name must be added to the light set and to both copies of the dark set. `Theme` (in `<head>`) applies the reader's choice, and `setLook` applies page colours and `__DARK__`.
- **Printing.** New buttons, bars and panels must be hidden in the `@media print` block.

## Release number

It is in `<p id="version">` in `index.html`, shown under the page list. Raise it once in every pull request that changes the app: 1.0 to 1.1 for features and fixes, 2.0 if older wikis would stop working. After 1.9 comes 1.10. Changes to notes or tests alone don't need a new number.

Every commit that changes what users see must also update the **Changes** table at the bottom of `pages/wiki_help.js`. Add a row for a new release number, or add to the row for the current one. Rows go newest first. Write for readers of the wiki, not developers, and link to the help section where there is one. A fix to an earlier release goes in that release's row, marked "Fixed on (date)".

## Data files

- `pages/*.js` is `WikiDefine({title, content, modified});` and `resources/contents.js` is `window.WIKI_INDEX = {...};`. The argument must be strict JSON, because both files are also read with a regex and `JSON.parse`.
- A page's `title` must match its key in `contents.js`. Adding, renaming or removing a page by hand means changing both files.
- `files/` holds pictures and attachments. The app creates `history/` (earlier page versions); it is gitignored.
- `pages/` is the demo content users see. When a feature changes, update `pages/wiki_help.js` to match.

## Things that are easy to break

- **Parser safety.** `render()` escapes all HTML first, then applies markup, and its output goes into `innerHTML`. Inside `inline()`, text is already escaped: use `unesc` for titles and paths, and `esc` before putting them back. `inline()` runs its replacements in sequence over its own output, so any tag with an attribute must go through `hold()`, or a later step can rewrite the attribute and let text break out of it. In app code use `textContent`, not `innerHTML`.
- **`PARSER-START` / `PARSER-END`, the `// ----- Reading -----` comment and the functions named in `test/`.** The tests use them to extract code from `index.html`.
- **Save order** in `doSaveAll`: check for conflicts, then deletions, then pages, then the index last, so it never points to a missing file. `keepVersion` runs before every overwrite or delete.
- **Unsaved state** is held in `dirtyPages`, `deletedFiles` and `indexDirty`. `state.disk` and `state.diskIndex` record what was last seen on disk, for spotting outside changes. Code that reads or writes files must keep them current.
- **Unsaved typing.** Anything that closes the editor or changes `state.current` while editing must call `okToDiscard()` first. Drafts are kept in `localStorage`.
- **Async rendering.** After an `await` in a render function, stop if `seq !== renderSeq`.
- **Remembered folder.** Chrome shares IndexedDB between all `file://` pages, so keys must include the wiki's address (`folderKey`), and a folder is only reconnected if its index matches (`holdsThisWiki`).

## Conventions

- Plain modern JavaScript, two-space indent, semicolons, short comments that explain why.
- Interface text is plain British English for non-technical users.
