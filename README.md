# Shiv&Shu portfolio

Shivanshu Shukla’s portfolio follows his computer science studies at PW IOI, semester projects, and personal work.

## Run locally

```sh
python3 -m http.server 8080
```

Open http://localhost:8080. The static Vercel configuration serves the repository directly.

## Implementation

- `index.html` contains the portfolio content and links.
- `styles.css`, `refinements.css`, and `chapters.css` style the homepage, full-screen menu, and portfolio chapters.
- The homepage uses the original portrait. On a hover-capable device, pointer movement bends a ribbon of light trails behind the still photo.
- `motion-scene.js` and `scroll-motion.css` animate the folded-metal studies, chapter backgrounds, and section entrances while they are in view.
- `portfolio.js` coordinates the skippable loading sequence, and section reveals. `refinements.js` handles the menu and wheel scrolling.

Selected Work pairs each project with its repository and uses scroll-driven perspective. Reduced-motion mode shows the original portrait and still project previews. SevaRecover’s included interface demo uses sample data.

The learning journey uses `journey.css` and `journey.js`: five visuals pair with the chapters and change as the reader scrolls. Toolkit notes appear alongside the related chapters. Reduced-motion preferences remove the animated transitions and keep the text in a compact layout.

The hiring action and the Connect email button open the same right-side composer. For live delivery, set server-side `RESEND_API_KEY` and `PORTFOLIO_MAIL_FROM` (a verified sender) for the Vercel `/api/contact` function. The static Python server previews the interface. Use Vercel Dev to exercise the sending endpoint locally.
