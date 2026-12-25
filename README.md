# Shiv&Shu portfolio

Shivanshu Shukla’s portfolio follows his computer science studies at PW IOI, semester projects, and personal work.

## Run locally

```sh
npx vercel dev --listen 127.0.0.1:8097
```

Open http://127.0.0.1:8097. A static file server cannot run email verification.

## Implementation

- `index.html` contains the portfolio content and links.
- `styles.css`, `refinements.css`, and `chapters.css` style the homepage, full-screen menu, and portfolio chapters.
- The homepage uses the original portrait. On a hover-capable device, pointer movement bends a ribbon of light trails behind the still photo.
- `motion-scene.js` and `scroll-motion.css` animate the folded-metal studies, chapter backgrounds, and section entrances while they are in view.
- `portfolio.js` coordinates the skippable loading sequence, and section reveals. `refinements.js` handles the menu and wheel scrolling.

Selected Work pairs each project with its repository and uses scroll-driven perspective. Reduced-motion mode shows the original portrait and still project previews. SevaRecover’s included interface demo uses sample data.

The learning journey uses `journey.css` and `journey.js`: five visuals pair with the chapters and change as the reader scrolls. Toolkit notes appear alongside the related chapters. Reduced-motion preferences remove the animated transitions and keep the text in a compact layout.

## Contact form

Visitors enter their email under From. The fixed recipient is shivanshushukla2602@gmail.com. The visitor’s address is used for replies. The mail provider uses its own authenticated sender.

The composer uses three actions at `/api/contact`. Verify email checks the domain and sends a 10-minute code to the visitor. Check code authenticates the address and grants permission to forward the exact draft to the portfolio inbox until the code expires. Send validates this permission before forwarding the message. Editing a draft requires a fresh code. The animation starts after the provider accepts the message.

### Enable delivery

1. Verify the recipient above as a sender in [Brevo](https://app.brevo.com/) and enable transactional mail. Add `BREVO_API_KEY` to the project's Vercel environment variables for the environments you use. Alternatively, supply `RESEND_API_KEY` and `PORTFOLIO_MAIL_FROM` for a verified Resend domain that can deliver to external visitors.
2. Disable the old public Web3Forms form at the provider. Removing its key from this site cannot revoke copies from previous versions.
3. Redeploy after changing production settings. Restart Vercel Dev after changing development settings. Keep provider keys server-side and out of Git.
4. Run `node --test tests/contact.test.cjs` for simulated verification and delivery. Confirm live delivery using an inbox you control.

Verification proofs are signed on the server. Abuse limits and the replay cache are per function instance. Provider idempotency keys reuse the challenge ID across instances. Use a shared rate limiter for high-traffic deployments.

The animated globe uses public-domain [Natural Earth land outlines](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/).
