// Spring Creek Render Studio — secure rendering proxy (Vercel serverless function)
// Receives photo + mask + prompt from the app, runs FLUX.1 [pro] Fill on fal.ai,
// and for quality:"high" chains a Clarity upscale pass. Your FAL_KEY lives ONLY
// in the host's environment variables — never in the browser.

import { fal } from "@fal-ai/client";

const FILL_MODEL = "fal-ai/flux-pro/v1/fill";      // $0.05 / megapixel
const UPSCALE_MODEL = "fal-ai/clarity-upscaler";   // $0.03 / megapixel
const MAX_INLINE_BYTES = 3_500_000;                // return base64 below this size

export const config = { api: { bodyParser: { sizeLimit: "12mb" } } };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "POST only" });
  }
  if (!process.env.FAL_KEY) {
    return res.status(500).json({
      error: "FAL_KEY is not set. Add it in your host's Environment Variables and redeploy."
    });
  }
  fal.config({ credentials: process.env.FAL_KEY });

  try {
    const { imageDataUrl, maskDataUrl, prompt, quality } = req.body || {};
    if (!imageDataUrl || !maskDataUrl || !prompt) {
      return res.status(400).json({ error: "Missing imageDataUrl, maskDataUrl, or prompt." });
    }

    // data URLs -> Blobs -> fal storage URLs
    const toBlob = (d) =>
      new Blob([Buffer.from(d.split(",")[1], "base64")], { type: "image/png" });
    const image_url = await fal.storage.upload(toBlob(imageDataUrl));
    const mask_url = await fal.storage.upload(toBlob(maskDataUrl));

    // 1) Masked inpaint — replaces ONLY the white-masked area
    const fill = await fal.subscribe(FILL_MODEL, {
      input: { prompt, image_url, mask_url }
    });
    let outUrl = fill?.data?.images?.[0]?.url;
    if (!outUrl) throw new Error("Fill model returned no image.");

    // 2) Optional high-detail pass (Clarity upscale). If the upscaler's input
    //    schema has changed, we fall back to the standard render rather than fail.
    let note;
    if (quality === "high") {
      try {
        const up = await fal.subscribe(UPSCALE_MODEL, {
          input: { image_url: outUrl, upscale_factor: 2 }
        });
        const upUrl = up?.data?.image?.url || up?.data?.images?.[0]?.url;
        if (upUrl) outUrl = upUrl;
        else note = "High-detail pass returned no image; standard render returned.";
      } catch (e) {
        note = "High-detail pass failed (" + e.message + "); standard render returned.";
      }
    }

    // Fetch the result and return base64 when small enough (avoids canvas CORS
    // issues for the branded PNG export); otherwise return the URL.
    const imgResp = await fetch(outUrl);
    const buf = Buffer.from(await imgResp.arrayBuffer());
    const ct = imgResp.headers.get("content-type") || "image/png";
    if (buf.length < MAX_INLINE_BYTES) {
      return res.status(200).json({
        dataUrl: "data:" + ct + ";base64," + buf.toString("base64"),
        ...(note ? { note } : {})
      });
    }
    return res.status(200).json({ url: outUrl, ...(note ? { note } : {}) });
  } catch (e) {
    return res.status(500).json({ error: e.message || "Render failed." });
  }
}
