# CareVerse: Remote Health Monitoring Dashboard

A cloud-based remote health monitoring dashboard that keeps one live digital twin of a patient and shows it differently to patients, doctors and caregivers.

**Demo video:** https://youtu.be/XwyZ4CysLK8 · **Case study:** https://darshni-portfolio.pages.dev/projects/careverse · No permanent live site (the AWS free trial is time-limited)

## The problem
A single dashboard fails part of its audience. Raw clinical charts overwhelm a patient, and a one-line summary under-informs a doctor. The same patient data has to be presented differently depending on who is looking at it. This is an information design problem, not a permissions problem.

## What it does
- One live digital twin of the patient as the single source of truth
- Three role-specific interfaces built from the same twin fields: **patient**, **doctor** and **caregiver**
- A 4-second live refresh from a simulated wearable streaming readings into the cloud
- Clinical trend charts in the doctor view
- Automatic alerting, with one alert per transition into HIGH risk

## Key decisions
- **One twin, three presentations.** Every view reads the same fields, so the views can't drift apart.
- **Risk-first status.** The patient view once said recovery was going well while the doctor view showed HIGH. Making status risk-first means a slow-moving average can never contradict the live status.
- **Edge-triggered alerts.** One alert per move into HIGH, to avoid alert fatigue.
- **Event-driven cloud pipeline** on 12 AWS services, with GitHub Actions for CI and deployment.

## Tech
React, Vite, JavaScript, Recharts, AWS (12 services), GitHub Actions

## Run locally
```bash
git clone https://github.com/Darshni06/CareVerse
cd CareVerse
npm install
cp .env.example .env   # add your own endpoint values from your AWS deployment
npm run dev
```
The frontend needs the AWS backend to be deployed in your own account. Watch the demo video to see the full flow without setting anything up.

## Status and limitations
- Built solo between Aug and Oct 2026.
- The data comes from a **simulated wearable**, not real patients.
- No usability study has been run, so no impact is claimed. The project is built so that "does adaptive presentation help?" can be tested.
- The AWS deployment runs only while the free trial lasts.
