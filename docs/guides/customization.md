---
title: Customization
description: Customize the look and feel of Bulwark.
edition: both
---

# Customization

Branding is set in one of three places. Values saved by the wizard or the admin console win; environment variables fill in whatever they leave unset (in Bulwark Lite the same keys live in `config.json`, camel-cased; see [static hosting](/docs/deployment/static)):

- **Setup wizard:** the first-launch UI accepts file uploads for favicon, app logos, and login logos, along with company/legal URLs.
- **Admin console:** update branding at any time after setup without restarting.
- **Environment variables:** env-driven branding for deployments that never open the admin console.

```picture
name: branding-logos
alt: Images and logos on the Branding page: favicon, app logo and login logo are uploaded, each with a small preview
width: 728
1 | 69 | 23.3 | The address of a picture, if you don't upload one
2 | 89.8 | 11.2 | Uploads a file, up to 2 MB
3 | 83.7 | 23.5 | The logo as users see it
```

## Theming

Colors come from CSS custom properties. Override them and the change propagates through the whole app.

<img class="theme-light-only" src="/screenshots/light-settings-appearance.webp" alt="Appearance settings: light or dark, themes with a picture of each, and density with a live preview" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-settings-appearance.webp" alt="Appearance settings: light or dark, themes with a picture of each, and density with a live preview" width="5120" height="2880" />

### Light theme variables

```css
:root {
  --color-background: #ffffff;
  --color-foreground: #0f172a;
  --color-primary: #185aea;
  --color-primary-foreground: #ffffff;
  --color-secondary: #f8fafc;
  --color-secondary-foreground: #0f172a;
  --color-muted: #f1f5f9;
  --color-muted-foreground: #59687c;
  --color-accent: #dbeafe;
  --color-accent-foreground: #1e40af;
  --color-border: #e2e8f0;
  --color-input: #e2e8f0;
  --color-ring: #2563eb;
}
```

### Dark theme variables

```css
.dark {
  --color-background: #0a0a0a;
  --color-foreground: #fafafa;
  --color-primary: #fafafa;
  --color-primary-foreground: #171717;
  --color-secondary: #262626;
  --color-secondary-foreground: #fafafa;
  --color-muted: #262626;
  --color-muted-foreground: #adadad;
  --color-accent: #1e3a8a;
  --color-accent-foreground: #dbeafe;
  --color-border: rgba(128, 128, 128, 0.3);
  --color-input: #262626;
  --color-ring: #d4d4d4;
}
```

`app/globals.css` defines about 40 color tokens, including sidebar, card, popover and status colors. The ones above are the set worth overriding first, since almost everything else inherits from them.

### Theme modes

Three modes: light, dark, and system, which follows the OS preference. The choice is kept in `localStorage` and applied from a Zustand store.

### Built-in color themes

<img class="theme-light-only" src="/screenshots/light-themes.webp" alt="Theme picker, each card a mini mailbox drawn in that theme's colors" width="5120" height="2880" />
<img class="theme-dark-only" src="/screenshots/dark-themes.webp" alt="Theme picker, each card a mini mailbox drawn in that theme's colors" width="5120" height="2880" />

Color themes ship with Bulwark alongside the default: Flat fields, Qui, Aurora Glass and Onyx, a neutral black and graphite theme without a brand color. Up to 1.26.3, Nord, Catppuccin, Solarized and Roundcube Elastic come with it too. In Appearance settings each one has a small picture of the mailbox, drawn with the theme's own colors, lines and corners, in the mode you use. Clicking the theme that's already active does nothing. Admins can add more themes as ZIP bundles in the admin console or from the marketplace, set the default and force one theme on for everybody. From 1.26.4 the last card of the list leads to the themes in the [extension directory](https://extensions.bulwarkmail.org/themes), and takes admins to the marketplace.

From 1.26.4, Nord, Catppuccin, Solarized and Roundcube Elastic are no longer built in but in the [extension directory](https://extensions.bulwarkmail.org/themes). Whoever had picked one sees the default theme until an admin installs it, and then gets it back, with their own color changes. A default or forced theme an admin had set comes back the same way, and one that was hidden stays hidden. Bulwark Lite has no marketplace: add the files of the theme to its [own themes](/docs/deployment/static#your-own-themes) there.

From 1.26 a theme can also arrange the window, such as **Bolt**, which works and looks much like Thunderbird. Its card says what it changes besides the colours. Such a theme lies over your settings without changing them: what you change while it is on stays with the theme, and your own settings are back when you pick another one. A setting your admin locked stays locked.

From 1.26.4, **Customise colours** below the theme list overrides individual colours of the active theme (accent, surfaces, text, borders and status), separately for light and dark mode, with reset buttons for one colour, the current mode or all overrides.

## App name

Change the application name displayed in the UI:

```env
APP_NAME=YourMail
```

## Favicon

Replace the browser tab icon with your own:

```env
FAVICON_URL=/branding/my-favicon.svg
```

Uploads in the setup wizard and the admin console take SVG, PNG, JPEG, WebP or ICO files up to 2 MB, for the favicon and both logos. Bulwark checks no pixel sizes; SVG stays sharp at every size.

Place your favicon file in the `public/branding/` directory, or provide an absolute URL.

When not set, the default Bulwark favicon is used.

## PWA branding

On a static host, [Bulwark Lite](/docs/deployment/static#configjson) uses `manifest.webmanifest`. To change the install name, edit `name` and `short_name` in that file too, or rebuild with `LITE_APP_NAME`.

Full webmail generates the manifest from its runtime settings. You can customize the install experience and the splash screen.

```env
APP_NAME=Acme Mail
APP_SHORT_NAME=Acme              # Home screen label, defaults to APP_NAME
APP_DESCRIPTION=Acme webmail     # Shown by the OS during install
PWA_ICON_URL=/branding/acme-icon.svg
PWA_THEME_COLOR=#0f172a          # Browser UI chrome color (status bar on Android)
PWA_BACKGROUND_COLOR=#ffffff     # Splash screen background
```

| Variable               | Purpose                                                               | Default                  |
| ---------------------- | --------------------------------------------------------------------- | ------------------------ |
| `APP_SHORT_NAME`       | Short label on the home screen and install prompt                     | falls back to `APP_NAME` |
| `APP_DESCRIPTION`      | Description shown by the OS install dialog                            | generic description      |
| `PWA_ICON_URL`         | Source image used to auto-generate 192/512 PNG plus maskable variants | `FAVICON_URL`            |
| `PWA_THEME_COLOR`      | Color applied to the browser UI when launched as a PWA                | `#ffffff`                |
| `PWA_BACKGROUND_COLOR` | Splash screen background while the app is loading                     | `#ffffff`                |

Bulwark generates the 192 and 512 px icons, regular and maskable, from `PWA_ICON_URL` (or `FAVICON_URL`), so one source image is enough. SVG is recommended for best quality at all sizes; if PNG, use ≥512×512px.

For more on PWA features (install flow, service worker, install-prompt UX), see the [Progressive Web App](/docs/features/pwa) page.

## Sidebar logo

Add your brand logo to the top of the navigation rail (visible in the main app after login):

```env
APP_LOGO_LIGHT_URL=/branding/my-logo-color.svg
APP_LOGO_DARK_URL=/branding/my-logo-white.svg
```

The logo shows at 32×32 at the top of the navigation rail, and in the top bar of the **Full width** layout.

If only one variant is provided, it is used for both light and dark modes. If neither is set, no logo appears in the sidebar.

## Login page logo

Customize the logo on the login page:

```env
LOGIN_LOGO_LIGHT_URL=/branding/my-login-logo.svg
LOGIN_LOGO_DARK_URL=/branding/my-login-logo-white.svg
```

The login logo fits a 64×64 box unless you set `LOGIN_LOGO_MAX_HEIGHT` or `LOGIN_LOGO_MAX_WIDTH` (any CSS length, such as `230px`), which helps with a wide wordmark.

When not set, the default Bulwark logo is used.

## Login page branding

Customize the login page with company information:

```env
LOGIN_COMPANY_NAME=Your Company
LOGIN_WEBSITE_URL=https://yourcompany.com
LOGIN_IMPRINT_URL=https://yourcompany.com/imprint
LOGIN_PRIVACY_POLICY_URL=https://yourcompany.com/privacy
# A "Forgot your password?" link under the password field.
LOGIN_FORGOT_PASSWORD_URL=https://account.yourcompany.com/reset
```

### Welcome text

Tell users about your service before they sign in. Set it in **Admin > Branding > Login page**, also per domain, or in the environment:

```env
LOGIN_WELCOME_TITLE=Welcome to Example Mail
LOGIN_WELCOME_TEXT="Your mail is stored in **Denmark**.\n\nQuestions? [Contact us](https://example.com/support)."
```

The text sits in the sign-in card. With the split layout below, it sits beside the card on screens 1024px and wider. An empty line (or `\n\n`) starts a new paragraph; `**bold**`, `*italic*` and http(s) or mailto links work, HTML does not. The same text shows in every language.

### Layout and background

Without further settings the form sits in a card on the app's own sidebar colour. You can put a picture behind it and choose how the form sits on the page. Set it in **Admin > Branding > Login page**, where you can also upload the pictures, see a preview and set all of it per domain, or in the environment:

```env
# "centered" (default): the form in a card over the background.
# "split": the form in a panel at the side, the picture fills the rest (screens 1024px and wider).
LOGIN_LAYOUT=split
LOGIN_BACKGROUND_LIGHT_URL=https://yourcompany.com/login-day.jpg
LOGIN_BACKGROUND_DARK_URL=https://yourcompany.com/login-night.jpg
# Darken (0-80, percent) and blur (0-24, px) the picture.
LOGIN_BACKGROUND_DIM=30
LOGIN_BACKGROUND_BLUR=8
```

Dark mode uses the light picture when it has none of its own. Uploaded backgrounds can be JPEG, PNG, WebP or SVG up to 5 MB. On phones the split layout falls back to the card.

For your own colours on the sign-in page, install a theme in the admin console and switch on **Always on for everyone**, or set it as **Default theme**. The sign-in page shows it to every visitor, also in a browser that never signed in.

## In-app settings

Settings has its pages in three groups: Account, Password & sign-in, Privacy & security, Sharing, Notifications, General, Offline, Appearance and Accessibility; then Message list, Reading, Composing, Folders & tags, Filters, Out of office and Recover deleted items for mail; then Calendar, Contacts, Files and Add-ons. Backup & import and About come last. Some pages only show when the server supports the feature or the admin turned it on, and the search box at the top finds any option. The main preferences, by topic:

### Appearance and layout

- **Density** (Appearance) - Extra compact, Compact, Regular, Regular without avatars or Comfortable. The two compact settings hide the preview line. Extra compact and Regular without avatars leave out the avatar or sender logo at the start of each row; Regular without avatars keeps Regular's spacing and preview line. In `policy.json` the new one is `regular-no-avatars`
- **Text size** and **Reduce motion** - on the Accessibility page; text size goes from 87.5% to 200%
- **Theme:** light, dark, or system
- **Always show emails in light mode:** avoid dark-mode color transformation for problematic HTML mail. In a dark theme the composer's writing area is a light page too, so you see the message as most recipients will. The fields and toolbar stay dark
- **Toolbar position:** top or below subject
- **Interface layout** (Appearance): **Default** has apps and folders on the left and search above the list. In **Full width** (called Search bar on top before) the list fills the window, a message opens in its place and search is at the top. [**Tabs**](/docs/features/tabs) keep messages, folders and apps open side by side
- **Inbox type:** in the **Full width** layout, **Unread first** shows your 25 newest unread messages in an Unread section above Everything else. If you have more unread mail than fits, use the arrows next to the section's counter to see older unread messages
- **Mail layout:** choose between **Split pane** (three-pane), **Focused list**, **Reading pane at bottom**, and **Reading pane at bottom, full width**
- **Quick hover actions** (Message list) - choose which buttons a row shows when you point at it and where they sit (with avatar in Focused list for compact density and above). Under **Order**, drag a button or use its arrows to move it, the buttons of plugins and team mailboxes included (from 1.25). A row shows the first two plugin buttons; the others are in its menu
- **Sidebar apps** (Add-ons) - In full webmail, add your own apps and links to the navigation rail, reorder them and choose which show on phones. Lite shows only the apps the operator supplies
- **Account switcher visibility:** hide or show the account switcher in the sidebar
- **Account avatars:** show account avatars on the navigation rail
- **Show total message count:** add the total to the unread count next to folders and tags (off by default)
- **Junk folder avatars:** show or hide avatars in the Junk folder (off by default)
- **Folder expansion:** remembered across sessions

### Date and time

- **Date format:** smart, Relative or Always full date
- **Date format region:** automatic, ISO 8601, Day/Month/Year or Month/Day/Year. Date fields you type into follow it too, and their calendar starts on your first day of the week (from 1.25)
- **Time format:** 12-hour or 24-hour, applied consistently across calendar and email
- **Time zone:** follow the browser, or pick a zone explicitly
- **First day of week:** Monday, Saturday or Sunday
- **Show time in month view:** display event start time in the month view
- **Show week numbers:** in the mini-calendar
- **Birthday calendar:** toggle the auto-generated birthday calendar
- **Hover preview:** configure calendar event hover preview behavior

### Mail behavior

- **Open at start** (General) - the app Bulwark opens with: Mail, Calendar, Contacts or Tasks (from 1.25). A link to a message still opens that message, and an app the admin turned off falls back to Mail. With [tabs](/docs/features/tabs) it has no effect: they open on the ones you had. Admins can set a default or lock it in `policy.json` (`startApp`)
- **Conversation threading:** enable or disable
- **Show the whole conversation** (Reading) - a message opens with the other messages of its conversation around it. When off, the reader shows only the message you open, in the **Default** and **Full width** layouts, and a click on a conversation in the list unfolds it into its messages. On a phone the conversation opens as a list with its newest message open. Admins can set a default or lock it
- **Select messages like a desktop mail program** (Reading) - off by default. Ctrl, ⌘ or Shift click includes the open message, and a plain click opens a message, clears the selection and leaves a conversation folded. Themes such as Bolt turn it on; phones keep selecting by tap. Admins can set a default or lock it (`desktopClicks`)
- **Open previews** (Reading) - where an attachment opens when you click it. **Over the whole window** is the default. **In the mail area** keeps the folders beside the file, and the back arrow, Escape or another folder closes it. Phones always use the whole screen. Admins can set a default or lock it (`attachmentPreviewIn`)
- **Mark as read delay:** instant, delayed (configurable), or never
- **Delete action:** move to trash or permanent delete
- **When emptying a folder:** the same as the delete action, move to Trash, or delete permanently. Trash and Spam are always emptied for good
- **Archive mode:** direct, by year, or by year/month
- **Attachment position:** next to sender or Below header
- **Double-click a message** (Reading) - open the message in the reading pane or in a new window. Only shown in the installed app; the desktop app has its own switch in its window settings. Admins can set a default or lock it
- **After deleting, archiving, moving or marking unread** (Reading, from 1.26.4) - **Automatic** (opens the next message when the list stays visible, goes back to the list otherwise), **Go back to the list**, or **Open the next message**. When your organisation sets a default or locks `returnToListAfterAction`, **Automatic** isn't offered
- **Composer mode:** rich text or plain text only
- **Auto-select reply identity:** match reply identity to original recipient, by exact address or by domain
- **Collect addresses you write to** (Composing) - keeps recipients who are in none of your address books in a Collected Addresses book on the server and suggests them when you compose ([details](/docs/features/contacts#autocomplete)). Off by default. Admins can set a default or lock it
- **Message list order:** unread, starred or tagged first, or custom sort levels, for the Inbox or every folder
- **Reply-to addresses** (Account) - set for each address under Addresses and signatures, next to its name and signature
- **Signature position:** above or below quoted text, one setting for all addresses
- **From-header override:** allow overriding the From header in the composer for catch-all aliases
- **Sub-addressing delimiter:** customize the character separating user and tag in plus-addressing (`user+tag@…`)
- **External content:** ask, block, or allow by default
- **Forgotten attachment warning:** detect attachment-related keywords in the body and warn before send
- **Quick reply:** show or hide the quick reply box below messages
- **Quoted text in replies:** Collapsed hides the earlier messages quoted in a reply behind •••, Expanded shows them in full when you open a reply
- **Always collapse quoted text** (Reading) - hides the quoted text of a message behind ••• even when a reply or signature follows it. When off, only a quote at the end of a message starts collapsed. In a plain text message it folds every quoted block that has text before it. Admins can set a default or lock it
- **Replies under the message:** open a reply or forward under its message, which folds to one line, or in the whole reading pane like a new message
- **Default mail program:** register Bulwark as the system mail handler

### Notifications

- **Notification sound picker:** choose from bundled sounds with preview playback

### Contacts and calendar

- **Group contacts by first letter:** toggle A-Z grouping with sticky section headers
- **Sort contacts by:** first or last name
- **Free scrolling:** continuous month, week and day views, or one period at a time

## Structured logging

Change the log level and format under **Server > Logging** in the admin console. Saved values take priority over the environment. To use the variables below, remove the corresponding overrides first.

```env
LOG_FORMAT=text   # "text" or "json"
LOG_LEVEL=info    # "debug", "info", "warn", "error"
```

`LOG_LEVEL` applies to the whole server. Use `LOG_FORMAT=json` for log collectors such as Loki, Elastic or Splunk.
