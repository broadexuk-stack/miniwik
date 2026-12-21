# To do

- [ ] **Paste or drag pictures into the editor.** Save the picture into `files/` and insert the markup. Needs a connected folder (Chrome or Edge); explain that in other browsers. Never overwrite an existing file.
- [ ] **What links here.** List the pages that link to the current one, built on the fly like the category pages.
- [ ] **Recent changes.** List pages newest first, using the dates already in `contents.js`.
- [ ] **Wanted pages.** List every link to a page that doesn't exist yet, and where it is used.
- [ ] **Dynamic file listing.** Code in a page that shows a list of what is in `files/`, or a folder inside it, with links, and stays up to date by itself. A browser can only look inside a folder once it is connected (Chrome or Edge), so keep a saved copy of the list for other browsers and read-only wikis.

## Done

- [x] **Editor keyboard shortcuts.** Ctrl+B bold, Ctrl+I italic, Ctrl+K page link (Cmd on a Mac), shown when you hold the mouse over the buttons.
- [x] **Links to a section.** `[[Wiki Help#Saving]]` and `[[#Saving]]` open the page at that heading. Renaming a page updates them too, and page names can no longer contain #.
- [x] **Protect unsaved typing.** Warns before the tab closes, and keeps a draft that can be restored. Also fixed: choosing a folder while editing could save the text into Main Page.
- [x] **Play video and audio on the page.** `[[File:clip.mp4]]` and `[[File:song.mp3]]` show a player; `[[Media:...]]` still gives a link.
- [x] **Sortable table columns.** `class="wikitable sortable"`, with MediaWiki's `unsortable` and `sortbottom`.
- [x] **Clean printing.** Prints only the page, in light colours, with website addresses in tiny writing under their links.
- [x] **Page background and text colour.** A `<div style="...">` around the whole page, as in MediaWiki, with a **Page colours** button. Also works for boxes and `<span>`.
- [x] **Dark mode control.** Light / Dark / System, and `__DARK__` for one page.
- [x] **Release number.** Shown under the page list, starting at 1.0.
