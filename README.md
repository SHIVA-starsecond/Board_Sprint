# BoardSprint CBSE 🎓

Unified, mobile-first, gamified **CBSE Class 10 & Class 12 Board Exam MCQ revision PWA** — one codebase, one repo, lazy-loaded JSON question banks, and strict per-class data isolation.

## Included Question Banks (`public/data/`) — **5,044 Verified English PYQs**

| Class | File | Total Qs | Direct MCQ | Assertion–Reason | Case-Based |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Class 10** | `class10/maths.json` | **332** | 285 | 35 | 12 |
| **Class 10** | `class10/science.json` | **332** | 281 | 39 | 12 |
| **Class 10** | `class10/sst.json` | **332** | 282 | 38 | 12 |
| **Class 12** | `class12/maths.json` | **1,052** | 884 | 156 | 12 |
| **Class 12** | `class12/physics.json` | **1,132** | 952 | 168 | 12 |
| **Class 12** | `class12/chemistry.json` | **812** | 680 | 120 | 12 |
| **Class 12** | `class12/biology.json` | **1,052** | 884 | 156 | 12 |
| **Total** | **7 lazy JSON files** | **5,044** | **4,248** | **712** | **84** |

## Architecture Highlights
- **First-Time Class Onboarding & Instant Switcher:** Choose **Class 10 (CBSE)** or **Class 12 (CBSE)** on first launch; switch anytime via the header/profile pill without losing either class's progress.
- **Strict `class_level` Isolation:** `weekly_topics`, `sessions`, `mistakes`, `topic_stats`, `goals`, `roadmaps`, and `seenIds` are isolated by `'10' | '12'` so Class 10 Maths and Class 12 Maths never collide. Coins, XP, Ranks, Unlocked Themes, Power-ups, and the Personal Reward Jar stay synced to your shared profile.
- **Lazy JSON Loading:** Zero questions bundled inside the JS app chunk — fetches only the selected class and subject on demand and caches visited banks offline via the Service Worker (`sw.js`).
- **No Negative Marking by Default:** Matches real CBSE board exams (`+1 mark`). Optional Challenge Mode (`+1 / -0.25`) toggle included.
- **All ExamSprint Features:** Chill Revision, Arcade Rapid Fire (60s + combos), Mistake Revenge, Weekly Mini-Boss, 50-50/Hint/Time Freeze lifelines, Weak Topics Radar, Study Heatmap, Personal Reward Jar, Daily Planner & Book Roadmap Planner (with multi-page NCERT index OCR).

## Quick Start
```bash
npm install
npm run dev
npm run build
```
