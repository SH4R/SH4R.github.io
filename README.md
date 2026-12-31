[sh4r.github.io](https://sh4r.github.io)

# sh4rOS 1.0.0 · Ursus

My cybersecurity portfolio runs as a simulated Linux desktop in your browser. Leave **guest** in the username field, keep the password blank and press Enter. Use HELP for login instructions.

## Two ways to explore

Choose **Portfolio** on the taskbar to read about my experience, skills and projects. No game progress is required.

**Incident 0xDEAD** is an optional forensic mystery. Start with the recovery notice on the guest desktop. Explore the file system, correlate archived events and submit an evidence-based report. The incident workspace is also available through the `incident` command. Its tools use the desktop profile, even when a terminal session switches users. Switch between Polish and English on the taskbar at any point in the investigation. Both languages share progress, virtual paths and raw log data.

The Shift Handbook includes a network diagram, asset records, procedures and service tickets. Mini SIEM combines raw SSH, VPN, access, firewall, system and revision records in a searchable UTC timeline. Track the leased IP between sources, review secondary alerts and support your findings with citations and confidence ratings. The root desktop offers report practice after the ending.

Progress and notes are shared by all simulated profiles in this browser. Never enter real passwords or sensitive information in the game. Factory reset clears local sh4rOS data. Archive recovery is fictional. Hash Utility uses SHA-256 over UTF-8 text with LF line endings and requires HTTPS or localhost.

## Current Features

- Polish and English interface, portfolio and case documents
- Local profiles, user switching, logout and automatic locking after three minutes of inactivity
- Manual restart with a simulated boot sequence, shutdown and power on
- Read-only system files, hidden files, local event logs and a restorable file in Trash
- Factory reset for local sh4rOS data

- Interactive Linux-inspired desktop
- Desktop selection by click or drag, with grid snapping and automatic icon arrangement
- Double-click a desktop icon to open it, or tap once on touchscreens
- Right-click or long-press for desktop actions and file properties
- Per-session notifications and local logs with service names and severity levels
- Movable, resizable, minimizable and maximizable windows
- Application menu and taskbar
- Simulated terminal with `help`, `man`, file search, read-only `nano`, process monitoring and offline network commands
- Virtual Linux file system
- File explorer with directory navigation
- TXT and Markdown file support
- Personal profile, technical skills, work experience and training progress
- Projects section
- Theme selection:
  - Kali Linux
  - Matrix
  - Amber
  - Cyberpunk
- Cyberpunk desktop mascot with multiple poses randomly changing.
- Persistent theme settings and desktop icon positions

- Contact form with client-side validation, Cloudflare Turnstile and a honeypot

## Roadmap

### Easter Eggs
- [x] Visual fork bomb simulation
- [x] Visual ransomware simulation
- [ ] Hidden terminal commands
- [x] Simulated permissions, user switching with `su` and single-command elevation with `sudo`.

All system simulations will run safely within the browser without affecting the visitor's operating system.

### Security and Testing
- [x] Content Security Policy and Referrer Policy
- [x] Client-side contact form validation and explicit submission fields
- [x] Render TXT and Markdown as DOM nodes without interpreting raw HTML
- [ ] Contact form security testing
- [ ] Code review and security audit
- [ ] Cross-browser and mobile compatibility testing

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript
- Markdown
- Node.js (development utilities)
- GitHub Pages
- Formspree and the Fetch API for asynchronous contact form submissions
- Cloudflare Turnstile for spam protection

## Architecture

The project is a static web application designed to run on GitHub Pages without a dedicated backend.

Portfolio content is stored in a Linux-inspired directory structure, while the desktop environment and its applications are implemented using JavaScript.

## Browser security

The login page (`index.html`) hosts a separate `desktop.html` frame for each active session. Profiles, passwords and permissions are public simulations. Never place secrets in the virtual file system. Both pages block resources by default. On the desktop, local scripts, styles, images and file requests are allowed. Cloudflare Turnstile can load scripts and frames from `challenges.cloudflare.com`. Inline scripts and dynamic code evaluation are blocked.

The contact form uses Fetch. Only its Formspree endpoint is allowed for external requests through Fetch. Native form submissions are disabled. When changing the endpoint, update both `connect-src` and the form's `action`. Keep `strict-origin-when-cross-origin` so Formspree can check the origin without receiving the page path or query string.

On sh4r.github.io, the login page displays a link when embedded in a frame. Enforcing a framing policy requires the `frame-ancestors` HTTP response header. The desktop needs same-origin framing.

## Updating the fictional case

- Edit the scenario in `scripts/build-incident.mjs`. Run `node scripts/build-incident.mjs` to regenerate the archived log exports, the revision history and both evidence manifests. This overwrites generated records. Keep Polish story documents in `system/` and their English counterparts in `data/incident/en/` with matching, unique filenames. The work order uses the existing pair of README files in `system/opt/0xDEAD/`.
- Run `node scripts/index-system.mjs` after adding or renaming virtual files. Commit the generated files with the site. Neither utility runs in the browser.
- When replacing the evidence set, update the verification version in `js/apps/incident.js` so old checks do not count for changed documents.

## Portfolio content

- Edit the profile and experience in `data/portfolio/{pl,en}/`. The Polish skills and project documents live in `system/home/guest/Desktop/Skills/` and `system/home/guest/projects/`. Their English equivalents are in `data/portfolio/en/`.
- Update learning progress and verified certificate links in `js/apps/portfolio.js`. Course completion and industry certifications are listed separately.

## Publishing

Treat every file in `system/` as public, including hidden directories. Keep real credentials, private notes and raw incident exports outside this repository. The indexer reads the working directory, including untracked files. Review both `data/tree.json` and the staged files before publishing. Keep `0xDEAD-author.md` local. The fictional credentials and puzzle answers are visible in the site source.

## Project Status

Under active development.
