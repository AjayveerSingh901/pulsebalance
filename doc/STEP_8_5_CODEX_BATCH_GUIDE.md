# PulseBalance — Step 8.5 Codex Batch Guide (`160` New Exercises / `320` Diagrams)

> **Status:** **Stage 2 Complete** — All `8` collection manifests ready inside `assets/exercises/manifests/`.  
> **Target After Stage 3:** `84 + 160 = 244` offline exercises (`488` Male & Female `640×360` OLED JPG diagrams, `~7.5 MB` total).  
> **Rule:** Generate **Male first**, optimize & inspect, then generate **Female** using each exercise's own `maleReferencePath` so Male ↔ Female poses align 1:1!

---

## All 8 Manifests (`20` Exercises / `40` Diagrams Each)

| Batch | Manifest File | Collection | Diagrams |
| :-: | :--- | :--- | :---: |
| **1** | `assets/exercises/manifests/01_abs_core.json` | **Abs & Core** *(Start Here)* | `20` Male + `20` Female |
| **2** | `assets/exercises/manifests/02_butt_legs.json` | **Butt & Legs** | `20` Male + `20` Female |
| **3** | `assets/exercises/manifests/03_arms.json` | **Arms** | `20` Male + `20` Female |
| **4** | `assets/exercises/manifests/04_chest.json` | **Chest** | `20` Male + `20` Female |
| **5** | `assets/exercises/manifests/05_back.json` | **Back** | `20` Male + `20` Female |
| **6** | `assets/exercises/manifests/06_neck_shoulder.json` | **Neck & Shoulder** | `20` Male + `20` Female |
| **7** | `assets/exercises/manifests/07_stretching.json` | **Stretching** | `20` Male + `20` Female |
| **8** | `assets/exercises/manifests/08_office_desk.json` | **Office & Desk** | `20` Male + `20` Female |

*(Raw PNGs stay ignored by Git via `.gitignore`: `assets/exercises/raw/` and `assets/exercises/female/raw/`.)*

---

## Batch 1 — Abs & Core *(Copy-Paste Prompts for Codex in VS Code)*

### Step A — Generate `20` MALE Diagrams (`01_abs_core.json`)
Paste this into Codex:

```text
Read assets/exercises/manifests/01_abs_core.json carefully.

Generate ALL 20 MALE exercise illustrations listed in "exercises":
- Use the repo style references:
  - footwear "sneakers": assets/exercises/seed-ex-plank-hold.jpg (and assets/exercises/seed-ex-inchworm.jpg)
  - footwear "barefoot": assets/exercises/seed-ex-downward-dog.jpg (and assets/exercises/seed-ex-cat-cow.jpg)
- Follow EVERY rule in masterStyleRules.male strictly (16:9 canvas, solid flat #0F1115 background, clothed athletic male figure, thin #2F3035 ground line, Electric Lime #C8F550 ONLY for target muscle highlights and delicate arrows, zero text/numbers/labels/logos/watermarks).
- Save each raw PNG to entry.maleRawOutputPath (assets/exercises/raw/<id>.png).
- Skip any exercise whose entry.maleOutputPath already exists.

When done, run:
  powershell -ExecutionPolicy Bypass -File scripts/optimize-exercise-images.ps1 -ManifestPath assets/exercises/manifests/01_abs_core.json -RawDir assets/exercises/raw -OutDir assets/exercises

Do NOT edit any src/ files yet.
```

### Step B — Generate `20` FEMALE Diagrams (`01_abs_core.json`)
Run **only after** Step A's `20` Male JPGs exist in `assets/exercises/`:

```text
Read assets/exercises/manifests/01_abs_core.json carefully.

Generate ALL 20 FEMALE exercise illustrations listed in "exercises":
- For EACH exercise, pass its OWN entry.maleReferencePath (assets/exercises/<id>.jpg) as the primary image reference so pose, layout, equipment, highlights, and arrows match Male 1:1.
- Follow EVERY rule in masterStyleRules.female strictly (16:9 canvas, solid flat #0F1115 background, clothed athletic female figure with neat slate-gray ponytail, light-gray crew-neck t-shirt, medium-slate shorts, matching sneakers or barefoot per entry.footwear, Electric Lime #C8F550 highlights/arrows only, zero text/numbers/labels/logos/watermarks).
- Save each raw PNG to entry.femaleRawOutputPath (assets/exercises/female/raw/<id>.png).
- Skip any exercise whose entry.femaleOutputPath already exists.

When done, run:
  powershell -ExecutionPolicy Bypass -File scripts/optimize-exercise-images.ps1 -ManifestPath assets/exercises/manifests/01_abs_core.json -RawDir assets/exercises/female/raw -OutDir assets/exercises/female

Do NOT edit any src/ files yet.
```

---

## Reusing the Same Prompts for Batches `2–8`
Replace `01_abs_core.json` in **both** prompts above with:
- `02_butt_legs.json`
- `03_arms.json`
- `04_chest.json`
- `05_back.json`
- `06_neck_shoulder.json`
- `07_stretching.json`
- `08_office_desk.json`

*(Note: If older raw PNGs from previous batches are still inside `assets/exercises/raw/`, `optimize-exercise-images.ps1` safely ignores them and never modifies existing JPGs.)*

---

## Optimize Commands (If Running Manually)

```powershell
# Male (replace manifest filename for each batch)
powershell -ExecutionPolicy Bypass -File scripts/optimize-exercise-images.ps1 -ManifestPath assets/exercises/manifests/01_abs_core.json -RawDir assets/exercises/raw -OutDir assets/exercises

# Female (replace manifest filename for each batch)
powershell -ExecutionPolicy Bypass -File scripts/optimize-exercise-images.ps1 -ManifestPath assets/exercises/manifests/01_abs_core.json -RawDir assets/exercises/female/raw -OutDir assets/exercises/female
```

When Batch 1 finishes, tell me to **move to Stage 3** and I'll inspect every single generated diagram before we proceed!
