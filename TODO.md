# To do

## Done

- [x] **Galleries.** `<gallery>` shows thumbnails; clicking one fills the screen, with arrows to move through them. `{{Image:Photos}}` saves a gallery of a folder with an **Update list** button, like the catalogue, captioned with each JPEG's Windows Title (or Subject, Comments, or the file name) and the date taken.
- [x] **Folder catalogues.** `{{Files:Books}}` builds a catalogue of a folder in `files/`: totals, then a table of files for each folder, with sizes. An **Update list** button shows the last-updated date underneath; the folder is only read when it is clicked (Chrome or Edge), and other browsers show the saved catalogue. `[[Media:...]]` now links pictures too, as in MediaWiki, and names with `[ ]` or `|` can be linked.
- [x] **Editor keyboard shortcuts.** Ctrl+B bold, Ctrl+I italic, Ctrl+K page link (Cmd on a Mac), shown when you hold the mouse over the buttons.
- [x] **Links to a section.** `[[Wiki Help#Saving]]` and `[[#Saving]]` open the page at that heading. Renaming a page updates them too, and page names can no longer contain #.
- [x] **Protect unsaved typing.** Warns before the tab closes, and keeps a draft that can be restored. Also fixed: choosing a folder while editing could save the text into Main Page.
- [x] **Play video and audio on the page.** `[[File:clip.mp4]]` and `[[File:song.mp3]]` show a player; `[[Media:...]]` still gives a link.
- [x] **Sortable table columns.** `class="wikitable sortable"`, with MediaWiki's `unsortable` and `sortbottom`.
- [x] **Clean printing.** Prints only the page, in light colours, with website addresses in tiny writing under their links.
- [x] **Page background and text colour.** A `<div style="...">` around the whole page, as in MediaWiki, with a **Page colours** button. Also works for boxes and `<span>`.
- [x] **Dark mode control.** Light / Dark / System, and `__DARK__` for one page.
- [x] **Release number.** Shown under the page list, starting at 1.0.
 