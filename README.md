[sh4r.github.io](https://sh4r.github.io)

# sh4rOS 1.0.0 · Ursus

My cybersecurity portfolio runs as a simulated Linux desktop in your browser. Leave **guest** in the username field, keep the password blank and press Enter. Use HELP for login instructions.

## Current Features

- Polish and English interface, with portfolio content in its original language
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
- Personal information, technical skills, experience and certificates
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

The HTML policy cannot set `frame-ancestors`. Preventing other sites from framing the portfolio requires an HTTP response header.

## Project Status

Under active development.
