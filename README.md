# Vellum — Distraction-Free Reading

A minimal, high-fidelity reading environment designed to strip the noise from the web. Vellum allows users to extract the core content of any article, save it to a personal local library, and annotate texts without the distractions of ads, sidebars, and pop-ups.

## The Philosophy
Modern web browsing is cluttered. Vellum returns to the essence of reading by focusing on typography and whitespace. By converting complex webpages into a clean, serif-driven format, it reduces cognitive load and improves focus and retention.

## Key Features

- **Content Extraction**: Integrates with a dedicated extraction API to pull the primary text from any URL, removing navigation menus, ads, and irrelevant layout elements.
- **Local Personal Library**: Articles are stored locally in the browser, allowing users to build a permanent archive of important reads without needing a cloud account.
- **Integrated Annotation**: A slide-out notes drawer allows users to jot down thoughts or summarize key points while reading, with changes autosaved to the specific article.
- **Offline Access**: Built as a Progressive Web App (PWA) with Service Worker support, enabling users to access their saved library without an internet connection.
- **Adaptive Aesthetics**: 
    - **Bespoke Typography**: Uses *Libre Baskerville* for long-form reading and *Inter* for interface elements.
    - **Dynamic Theming**: A fully implemented dark mode that adjusts the stone-palette colors to reduce eye strain in low-light environments.
    - **Reading Metrics**: Automatically calculates estimated read time based on word count.

## Technical Implementation

Vellum is engineered for speed and stability, utilizing a modern "light-stack" architecture.

- **State Management**: Powered by **Alpine.js**, providing reactive UI components (drawers, theme toggles, and loading states) without the overhead of a heavy framework.
- **Client-Side Database**: Unlike simple key-value stores, Vellum uses **IndexedDB** via a custom wrapper. This allows for the storage of large amounts of text data and complex article objects that persist across sessions.
- **PWA Architecture**: Includes a `manifest.json` and service worker registration, making the app installable on desktop and mobile devices.
- **CSS Architecture**: Utilizes a utility-first CSS approach (similar to Tailwind) inlined for maximum stability and zero flashes of unstyled content (FOUC).
- **Asynchronous Data Flow**: Uses `async/await` patterns for API fetching and database transactions to ensure the UI remains responsive during data operations.

## Getting Started

Vellum is a client-side application and requires no backend installation for the end-user.

1. **Deploy**: Host the `index.html`, `app.js`, and `manifest.json` on any static web server (or open the file locally).
2. **Input**: Paste a URL from any news site, blog, or article into the landing page.
3. **Read**: Click "Read" to extract the text and enter the distraction-free mode.
4. **Manage**: Access the "Library" menu to view, re-read, or delete your saved archive.

## License
Distributed under the MIT License.

**Built by [Techmex](https://tech-mex.io)**
