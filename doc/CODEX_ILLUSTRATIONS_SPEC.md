# PulseBalance — Codex Automation Spec (`45` Remaining Routine Exercises → `100%` Coverage!)

> **Live Progress:** `25 / 84` illustrations already live (`162 / 234` steps = **`69.2%`**, `405.6 KB`).  
> Finishing all **`45` entries** in [CODEX_MANIFEST.json](../assets/exercises/CODEX_MANIFEST.json) takes **every single workout routine in the app to `100%` illustrated**!

---

## How to Run This in VS Code with Codex

### Option 1 — One-Paste Prompt (If Your Codex Has Built-In Image Generation)
Open Codex in VS Code and paste this **single prompt**:

```text
Read assets/exercises/CODEX_MANIFEST.json carefully.

Generate ALL 45 remaining exercise illustrations using the exact style references inside the repo:
- When footwear is "sneakers", attach/match: assets/exercises/seed-ex-plank-hold.jpg (and assets/exercises/seed-ex-inchworm.jpg)
- When footwear is "barefoot", attach/match: assets/exercises/seed-ex-downward-dog.jpg (and assets/exercises/seed-ex-cat-cow.jpg)

Follow every rule in masterStyleRules strictly (16:9 canvas, solid flat #0F1115 background, same clothed athletic male figure, thin #2F3035 ground line, Electric Lime #C8F550 ONLY for target muscle highlights and delicate arrows, zero text/labels/logos/watermarks).

Save every raw generated image into assets/exercises/raw/<id>.png (exact id from CODEX_MANIFEST.json, e.g. assets/exercises/raw/seed-ex-bear-crawl-hold.png).
Skip any file that already exists at outputPath (assets/exercises/<id>.jpg).

When finished, run:
  powershell -ExecutionPolicy Bypass -File scripts/optimize-exercise-images.ps1
That automatically converts and resizes all images to 640x360 JPG (quality 85, #0F1115 fill) into assets/exercises/<id>.jpg and verifies exact filename accuracy.

Do NOT modify src/constants/exerciseMedia.ts or any app source code yet — I will visually review the images first and wire them in cleanly.
```

---

### Option 2 — True 1-Click API Script (If Codex Is Code-Only in VS Code)
> **Heads-up:** OpenAI's Images API (`api.openai.com`) requires an **`OPENAI_API_KEY`** with API billing enabled (separate from a ChatGPT Plus subscription!).

If you have an `OPENAI_API_KEY`, paste this into Codex:

```text
Read assets/exercises/CODEX_MANIFEST.json.
Write a small Node script scripts/generate-with-openai.mjs (do NOT commit any API key; read process.env.OPENAI_API_KEY) that loops over every entry in CODEX_MANIFEST.json:
1. Skips entries where outputPath already exists on disk.
2. Uses OpenAI images.edit with model "gpt-image-1", size "1536x1024", passing the matching reference image (references.sneakers or references.barefoot) plus a prompt combining masterStyleRules + entry.name + entry.pose + entry.formCue.
3. Saves the returned base64 PNG to assets/exercises/raw/<id>.png.
4. Supports --limit N for testing 1-2 images first and retries transient 429/5xx errors cleanly.
Do NOT modify src/ files yet. Run with --limit 1 first so I can inspect the style match!
```

Then once all files land in `assets/exercises/raw/`, run **one command**:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/optimize-exercise-images.ps1
```

---

## After Generation (I Will Take Over From Here!)
Once you have images in `assets/exercises/`, just tell me **"check the new images"** and I will:
1. Visually inspect the batch for style/anatomy/glitches
2. Wire all approved IDs into `src/constants/exerciseMedia.ts`
3. Run `npm test`, `tsc --noEmit`, `npm run lint`, and `npx expo-doctor`
4. Verify live on `emulator-5554`, commit & push!
