# Cybersecurity Portfolio

**Live website: [sh4r.github.io](https://sh4r.github.io)**

A personal cybersecurity portfolio designed as an interactive Linux-inspired desktop environment.

The project combines a traditional portfolio with a simulated operating system, allowing visitors to explore my skills, experience and projects.

## Current Features

- Interactive Linux-inspired desktop
- Draggable desktop icons with grid snapping
- Movable, resizable, minimizable and maximizable windows
- Application menu and taskbar
- Interactive terminal with Linux-inspired commands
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
  - hannah montana (preview)
- Cyberpunk desktop mascot with multiple poses randomly changing.
- Persistent theme settings and desktop icon positions

- Contact form with client-side validation, Cloudflare Turnstile and a honeypot

## Roadmap

### System Simulation
- [ ] Extended Linux directory structure
- [ ] Simulated system logs
- [ ] System shutdown and startup
- [ ] User logout and login
- [ ] Multiple user profiles

### Easter Eggs
- [ ] Simulated fork bomb
- [ ] Fake ransomware simulation
- [ ] Hidden Hannah Montana theme
- [ ] Hidden terminal commands
- [ ] Commands that needs SUDO and programming simulated SUDO command.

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

The policy in `index.html` blocks resources by default. Local scripts, styles, images and file requests are allowed. Cloudflare Turnstile can load scripts and frames from `challenges.cloudflare.com`. Inline scripts and dynamic code evaluation are blocked.

The contact form uses Fetch. Only its Formspree endpoint is allowed for external requests through Fetch. Native form submissions are disabled. When changing the endpoint, update both `connect-src` and the form's `action`. Keep `strict-origin-when-cross-origin` so Formspree can check the origin without receiving the page path or query string.

The HTML policy cannot set `frame-ancestors`. Preventing other sites from framing the portfolio requires an HTTP response header.

## Project Status

Under active development.
