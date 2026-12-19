# To do

- [ ] **Protect unsaved typing (bug).** Closing or reloading the tab while typing in the editor loses the text with no warning, because the check only covers pages where Save page has been clicked. Add the warning, then keep a draft that can be restored. Drafts must be stored per wiki, as Chrome shares storage between all `file://` pages.
- [ ] **Play video and audio on the page.** At the moment `[[File:clip.mp4]]` and `[[File:song.mp3]]` only show a link. Show a player instead, with the same width, position and caption options as pictures. It has to work offline and over `file://`, and formats the browser can't play should still get a link.
- [ ] **Sortable table columns.** Click a column heading to sort the table by it, and click again to reverse the order. Numbers, dates and amounts such as $100 should sort by value, not as text. MediaWiki turns this on per table with `class="wikitable sortable"`, so pages copied from there would work unchanged. Sorting only changes the view, not the saved page.
- [ ] **Paste or drag pictures into the editor.** Save the picture into `files/` and insert the markup. Needs a connected folder (Chrome or Edge); explain that in other browsers. Never overwrite an existing file.
- [ ] **Links to a section**, such as `[[Wiki Help#Saving]]` and `[[#Saving]]`. Headings already have ids. Renaming a page must update these links too, and the "not supported" line in Wiki Help needs to go.
- [ ] **What links here.** List the pages that link to the current one, built on the fly like the category pages.
- [ ] **Recent changes.** List pages newest first, using the dates already in `contents.js`.
- [ ] **Wanted pages.** List every link to a page that doesn't exist yet, and where it is used.
- [ ] **Editor keyboard shortcuts.** Ctrl+B for bold, Ctrl+I for italic, Ctrl+K for a page link (Cmd on a Mac).
- [ ] **Clean printing.** Hide the page list, buttons and status when printing, and use light colours even in dark mode.

## Done
