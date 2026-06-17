# Spring Creek Render Studio — Live (Phase 2)

Photorealistic yard renderings: upload a photo, paint the lawn/beds to replace,
pick plants from the 2,059-plant master list, and generate. The painted area is
re-imagined as a water-wise xeriscape while the house stays untouched.

- **Standard** render: FLUX.1 [pro] Fill (fal.ai) — ~$0.05/render at app size
- **High detail**: adds a Clarity upscale pass — ~$0.10–0.12/render total
- **Mock** engine: free offline preview (great for demos; no key needed)

## Files
```
index.html       the app (works as Mock immediately; Live once deployed)
api/render.js    serverless proxy — holds your FAL_KEY, calls fal.ai
package.json     declares the @fal-ai/client dependency
```

## Deploy (about 20 minutes, free hosting)

1. **fal.ai key** — create an account at fal.ai, open Dashboard → Keys,
   create a key, add a small prepaid balance ($5 goes a long way).
2. **Put this folder on GitHub** (or skip to CLI below): new repo → upload
   these files exactly as laid out.
3. **Vercel** — at vercel.com: Add New → Project → import the repo.
   Before deploying, open Environment Variables and add:
   - Name: `FAL_KEY`  ·  Value: your fal.ai key
   Deploy. Your app is live at `https://<project>.vercel.app`.

   *CLI alternative:* install Node.js, then `npm i -g vercel`, run `vercel`
   in this folder, add FAL_KEY in the project settings, `vercel --prod`.
4. **Test** — open the live URL, upload a yard photo, paint the lawn,
   pick plants, set ENGINE to Live, Generate. First render ≈ a nickel.

## Security checklist
- FAL_KEY lives ONLY in Vercel's Environment Variables — never in
  index.html, never committed to GitHub, never pasted in chats.
- Before sharing the URL beyond your team, add a password/login so
  strangers can't spend your render credits (a good Phase 3 item).

## Troubleshooting
- **"FAL_KEY is not set"** → add the env var in Vercel and redeploy.
- **"Couldn't reach the render service"** → you opened index.html directly;
  Live needs the deployed site (or switch ENGINE to Mock).
- **High detail always falls back to standard** → the upscaler's input schema
  may have changed; check fal.ai/models/fal-ai/clarity-upscaler and adjust
  the `input` in api/render.js (it's one object).
- **413 / body too large** → keep the app's built-in 780px downscale; if you
  raise it, also raise `sizeLimit` in api/render.js.
- **Masked area looks wrong** → paint generously past bed edges, keep prompts
  concrete, generate 2–3 times and keep the best — that's normal workflow.

## Render quality tips (from the field protocol)
- Shoot level, even light (overcast or golden hour), whole bed + house edge in frame.
- Use the maturity checkbox for client-facing images — year-one xeriscapes look sparse.
- Log every client render in the Validation Tracker to learn what converts.
