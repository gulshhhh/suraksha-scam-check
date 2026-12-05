# Suraksha — Check it before you act

**PromptWars × Quad Bengaluru · Fraud Shield: Fighting AI-Powered Scams**

A free, private, on-device web app that helps a scared or rushed person decide whether a call/message is a scam — and tells them exactly what to do next.

🔗 **Live demo:** https://gulshhhh.github.io/suraksha-scam-check/
📦 **Repo:** https://github.com/gulshhhh/suraksha-scam-check
👤 **LinkedIn post:** https://www.linkedin.com/posts/gullu7xyz_i-built-suraksha-for-promptwars-quad-bengaluru-share-7534888884783104000-Rlh8/
🏆 **Challenge & rewards:** https://promptwars.in/index.html#rewards

---

## Submission checklist (Hack2Skill)

- [x] Public GitHub repo — https://github.com/gulshhhh/suraksha-scam-check
- [x] Deployed project — https://gulshhhh.github.io/suraksha-scam-check/
- [x] LinkedIn post — https://www.linkedin.com/posts/gullu7xyz_i-built-suraksha-for-promptwars-quad-bengaluru-share-7534888884783104000-Rlh8/
- Submit on Hack2Skill: https://promptwars.in/index.html#rewards
- Solo entry, English UI. Submissions close at 2:00 PM; only the latest of your two attempts counts.
- Rewards: top 3 per city event share a cash pool; every completer receives an official certificate; virtual challenges award Prompt Credits for the swag store.

---

## 1. The problem I picked

The brief offers two stages: **the approach** (how the scammer reaches you) and **the hook** (how they build trust and create panic).

I picked **the hook — fake police / CBI "digital arrest" and KYC/bank scams**.

Why this one:

- It targets the exact users in the brief: elderly parents, first-time smartphone users, students and job seekers.
- It hits at the worst possible moment: the victim is scared, rushed, and told to keep it secret — so they don't check with anyone.
- The damage is immediate and huge: OTPs, card details and transfers happen in minutes.
- The pattern is recognisable, so a lightweight tool can catch it without needing a backend or personal data.

**One-sentence solution:** Give the person a 10-second, judgment-free "is this a scam?" check that runs entirely on their phone, explains the warning signs in plain English, and ends with one-tap safety actions.

---

## 2. Step-by-step plan (how I solved it)

| Step | Decision | Why |
|---|---|---|
| 1 | Define the user moment: suspicious call/message *right now*, ~30 seconds, scared | Design for the moment of pressure, not for a demo |
| 2 | Choose a mobile-first single-page web app, 100% on-device | Works without signup, API keys or internet; easy to deploy as a static site |
| 3 | Three dead-simple inputs: paste message, describe call, 5 yes/no questions | Covers SMS, WhatsApp, email, phone calls and users who can't type well |
| 4 | Build a tiny on-device Naive Bayes text model trained on example scam/safe messages | Gives a scam-likelihood estimate — real AI, no network, no hallucination risk |
| 5 | Add 10 explainable warning-sign rules (urgency, threat, secrecy, OTP, money, links, offers, impersonation, cloned relative, courier) | The model says *how likely*; the rules say *why*, which builds trust |
| 6 | Turn the score into one calm verdict: **Stop / Be careful / Stay alert** | No jargon, no ambiguity for a frightened user |
| 7 | Always show "What to do right now" with steps and a 1930 / cybercrime.gov.in action | The tool must *act*, not just diagnose |
| 8 | Add read-aloud, huge tap targets, high contrast and simple words | Usable by elderly and first-time smartphone users |
| 9 | State "Nothing leaves your device" in the header | Privacy is part of the product for this audience |
| 10 | Add "Know the signs" education cards | Turns one scary moment into lasting awareness |
| 11 | Ship as static files + README + LinkedIn post | Meets the three submission links requirement |

---

## 3. What's inside

```
suraksha-scam-check/
├── index.html   # single-page UI: hero, checker, result, education, helplines
├── styles.css   # calm high-contrast design, mobile-first, large tap targets
├── app.js       # on-device Naive Bayes model + explainable warning-sign rules
└── README.md    # this file
```

**No dependencies. No build step. No backend. No API keys. No tracking.**

### How the detection works

1. `model(text)` — a multinomial Naive Bayes classifier trained at page load on a small built-in corpus of scam and ordinary messages, with Laplace smoothing. Returns a 0–100% likelihood.
2. `TEXT_FLAGS` — weighted patterns catch concrete tactics. Any OTP/threat request is treated as critical.
3. Rules and likelihood are combined into three verdicts. The matched rules are shown as "Warning signs we found" with a one-line plain-English explanation each.
4. Quick-check mode uses the same weights in a 5-question flow for people who can't type the message.

The rules are deliberately transparent: a user can see *why* the app warned them, which is safer than a black-box answer in a high-stress moment.

---

## 4. Run locally

Just open `index.html` in a browser, or:

```bash
cd suraksha-scam-check
python3 -m http.server 8000
# visit http://localhost:8000
```

---

## 5. Deploy (GitHub Pages)

```bash
git init
git add .
git commit -m "Suraksha: on-device scam checker"
git branch -M main
git remote add origin https://github.com/<your-username>/suraksha-scam-check.git
git push -u origin main
```

Then in your repo: **Settings → Pages → Source: Deploy from a branch → main → Save**.
Paste the resulting `https://<your-username>.github.io/suraksha-scam-check/` URL into the README and into your Hack2Skill submission.

---

## 6. LinkedIn post draft

> I built Suraksha for PromptWars × Quad Bengaluru — a free scam checker for the moment someone gets a scary call or message.
>
> A "CBI officer" says a case is registered. A "bank" asks for an OTP. A "relative" is in an accident and needs money now. The victim is scared, rushed and told to keep it secret — so they never check with family.
>
> Suraksha gives them a 10-second answer: paste the message, describe the call, or answer 5 yes/no questions. It uses a tiny on-device AI model plus plain-English warning signs to say "Stop, this looks like a scam" — then gives the exact next steps and a direct line to 1930.
>
> No signup. No server. Nothing leaves the device. Big buttons, simple words, and read-aloud for elderly users.
>
> Spot it. Stop it. Before it costs anything.
>
> Live demo: https://gulshhhh.github.io/suraksha-scam-check/
> Code: https://github.com/gulshhhh/suraksha-scam-check
> Connect with me: https://www.linkedin.com/in/gullu7xyz/

---

## 7. Notes / possible upgrades

- Add verified official phone numbers per bank so "call back" is one tap.
- Add an audio input flow (record the call → speech-to-text on-device) for the cloned-voice scam.
- Add Hindi and other Indic languages while keeping the submitted UI in English.
- Replace the tiny corpus with a larger trained classifier if an on-device model bundle is acceptable.

---

Built in English for Hack2Skill's AI evaluation. Solo submission.
