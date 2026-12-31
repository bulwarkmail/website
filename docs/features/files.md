---
title: Files
description: Cloud file browser and JMAP FileNode storage features.
edition: both
---

# Files

Stalwart stores files as JMAP FileNodes, and Bulwark browses them. Documents and media sit in the same interface as the mail and the calendar.

<img class="theme-light-only" src="/screenshots/light-files.webp" alt="The Bulwark file browser in list view" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-files.webp" alt="The Bulwark file browser in list view" width="5120" height="2880" />

## File browser

- Folder tree navigation with breadcrumb path over a real `FileNode` hierarchy
- Grid and list views
- Sorting by name, size, or date
- Starred folders and files, and recent files, in the sidebar
- **Upload** in the header, and **New** beside it for **Upload folder…**, **New folder…** and a new file. Names are typed in the list. If a file with that name exists when you upload one, a line above the list offers **Skip**, **Replace** and **Keep both**. A second upload in the same account starts when the first is through, and goes into the folder you started it in
- Select items with their checkboxes: the header says how many, and the details pane carries the selection (see below)
- Right-click context menu, with the rarer entries under **More actions**
- **Show hidden files**, the eye button in the toolbar, shows or hides files and folders whose name starts with a dot (from 1.25). On a phone it is in the menu. The same switch is in Settings > Files with advanced settings on
- In the grid view a sort button in the header; the list sorts by its column headings

### Search

Type in the search field, or press `/` first. The list keeps the names that match while you type. Below it come the matches from the folders further down and, under **Found inside the file**, the files with your words in their text. At the top of your files the search also covers what others share with you. Click a result to open the file, or the folder at the end of its row to go to where it is.

Stalwart reads the text of PDF, Word, Excel, OpenDocument, RTF, HTML and plain text files. It doesn't find text in pictures, in saved emails, or near the end of very long files. Words are found by their beginning, as in [mail](/docs/features/email/search). If the administrator turned off **Enable File Searching** in Stalwart, and without a connection, only names are found.

### The details pane

With several items selected, the details pane shows their icons, how many folders and files they are and their size, with **Download** as the main button and **Move to…**, **Copy** and **Delete** under it. With one item selected, it shows the item's preview, opens it with **Preview**, **Edit document** or **Open**, and lists **Download**, **Share**, **Rename**, **Duplicate**, **Move to…**, **Copy**, **Keep offline** and **Delete** with the item's details. In the Trash, **Restore** is the main button. Actions from plugins show there too. Where there is no room for the pane, on a tablet or a phone, a bar at the foot of the list holds the selection instead.

## Upload and download

- Upload individual files with progress tracking
- Folder upload via drag-and-drop or **New** > **Upload folder…** (recursive)
- Uploads go straight from the browser to the mail server's JMAP upload address, with progress and cancel. The file isn't loaded into memory first, so large uploads work, up to the server's upload limit.
- Download files or entire selections, unless your organisation turned downloads off ([device policies](/docs/guides/organisation/device-policies)); files then only preview
- Right-click a folder and choose **More actions > Download to a folder…** to save it with its folders and files into a folder on your computer, without a zip (Chrome and Edge on a computer). **Download as zip** works everywhere; photos and videos go into the zip without being compressed again, which makes it faster
- Upload size limits come from the server's configuration, so Bulwark knows what's allowed before you try
- Clipboard-style cut, copy, paste, and duplicate actions
- Drop zone fills the available viewport height for easy bulk drops
- Names that Stalwart refuses are adjusted before the upload: a reserved name such as `con.txt` is stored as `con_.txt`, control characters become `_`, and a name longer than 255 bytes is shortened, keeping its extension

> **Warning**
> Stalwart's FileNode storage is still maturing. Very large uploads can occasionally cause server instability. Use with caution in production deployments.

## Preview

<img class="theme-light-only" src="/screenshots/light-file-preview.webp" alt="A PDF opened in the preview" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-file-preview.webp" alt="A PDF opened in the preview" width="5120" height="2880" />

- Images (JPEG, PNG, WebP, GIF, SVG, AVIF and more)
- Text and source code (plain text)
- Markdown
- HTML, in a sandboxed frame
- Saved emails (`.eml`)
- Audio
- Video
- PDF, with zoom, search and page numbers. A PDF with a password asks for it, and Bulwark doesn't store the password

Images, PDFs (not on phones), text, Markdown, HTML files and attached messages can be printed from the preview's Print button, unless your organisation has turned printing off. The same preview opens attachments in mail.

## Office documents

Word-processor, spreadsheet and presentation files open for editing in place when a WOPI-capable office server is configured. Collabora Online, OnlyOffice and EuroOffice are the ones the integration was written against. Set `WOPI_CLIENT_URL` to the editor's base URL (Bulwark fetches its discovery document from `<url>/hosting/discovery`) and, if the editor reaches the webmail on a different hostname than the browser does, `WOPI_HOST_URL` to the address it should use. Leave `WOPI_CLIENT_URL` empty and the feature is off. You can set the same values in the admin console under **Server > Document editing**; a value saved there overrides the environment variable. The editor has to allow this webmail as a WOPI host. **New file formats** and **Template directory** (`WOPI_NEW_FILE_FORMATS`, `WOPI_TEMPLATE_DIR`) control what **New file** offers. The demo fixtures include office documents so you can see the integration without uploading anything.

<img class="theme-light-only" src="/screenshots/light-files-office.webp" alt="A spreadsheet from Files open for editing in the office editor inside Bulwark" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-files-office.webp" alt="A spreadsheet from Files open for editing in the office editor inside Bulwark" width="5120" height="2880" />

**Open documents in** (Settings → Files, from 1.26) picks where a document, PDF or image opens: over the page, in a tab of Bulwark (with [tabs](/docs/features/tabs) on), in a new browser tab or in a new window. Its menu offers the other places; in a browser, editable office files also offer **Edit in new browser tab** (including with [tabs](/docs/features/tabs) on) so you can keep Files open alongside the editor. The same document opens once: opening it again brings up the window that has it. Before a tab, a window or your session closes, Bulwark waits until the editor has saved. Ten minutes before the editor's access ends it says so and offers **Save and reopen**.

<div class="bw-note bw-note-brand"><b>Not in Lite.</b> Office editing relies on the Node.js server to broker the WOPI session, so the edit action is hidden and documents download instead.</div>

## Sharing

Files and folders can be shared with other users or groups on the server (JMAP sharing, RFC 9670). Pick the person or group, grant **Read only**, **Read & write** or **Manager** (an administrator can limit this to read only), and the item shows a shared indicator. Anything shared with you appears under **Shared with me**. **Read only** lets people open and download. **Read & write** also lets them add, change, rename and delete, including the shared folder or file itself. **Manager** also lets them share it with others.

On Stalwart 1.0, picking a principal from the server's directory needs directory queries, which are off by default. An administrator turns them on with **Allow Directory Queries** under **Settings > Files & Sharing > Sharing**; without them the list only offers your groups and the people who have shared something with you.

## Organization

- Create, rename, move, and delete folders
- Deleted files and folders go to the trash, where you can restore them or delete them for good. Empty the trash to free the space.
- Files are stored as real `FileNode` records in a nested hierarchy and listed via `FileNode/get`; each node's `nodeType` tells files, folders and links apart
- Symbolic links, which Stalwart 1.0 can store, show as links: they can be renamed, moved and deleted, but not opened or downloaded
- Files that legacy installs stored under flat, slash-encoded names are moved into folders automatically on first load
- Each file shows its size and modified date
- In the desktop app, **Attach** can offer the files you opened recently on this computer, once you allow it. **Recently opened files** under Settings > Privacy & security takes the permission back (from 1.26)
- Recent files prune themselves automatically when underlying nodes are deleted on the server

## On your computer

The [desktop app](/docs/features/pwa#desktop-app) can keep Files on your computer, under **Settings > Files on this computer**:

- **Synced folders:** a folder on this computer and a folder in Files are kept the same, in both directions. **Add folder…** picks the two.
- **Files drive** (Windows 10 version 1809 or later): your Files show in File Explorer like a drive, and a file is downloaded when you open it.

When a file was changed in both places, both versions are kept. **Recent activity** on the same page lists what was synced and what wasn't, with the reason.

On Windows, shortcuts in Files that point to another computer [aren't downloaded](/docs/features/pwa#files-on-your-computer). A file of yours with the same name as such a shortcut isn't sent; save it under another name.

## Integration

- Files use the same sign-in and permissions as the rest of Bulwark
- With several accounts connected, each account's files stay separate. In the Tabs layout, Files asks which account to open. **Always open this account** below the accounts skips the question, and Settings > Files has the same choice. From 1.26, so do its starred folders and recent files, and files you cut or copy can't be pasted into another account
- Attachments and stored files are one click apart
