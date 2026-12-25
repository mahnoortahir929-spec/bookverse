---
title: BookVerse
emoji: 📚
colorFrom: yellow
colorTo: gray
sdk: docker
app_port: 7860
pinned: false
---

# BookVerse — Archival 3D Digital Library

A full-stack **React + Vite + Express + SQLite** digital library featuring an interactive curved 3D bookshelf with **1,000 genuine unique books** across **10 curated categories** (100 books per category).

## Highlights
- **Interactive 3D Curved Bookshelf** with spring physics, virtual windowing, drag/swipe, wheel, keyboard navigation, and range scrubber.
- **10 Categories × 100 Unique Books = 1,000 Total** — Romance, Fantasy, Mystery, Thriller, Self-Help, Science Fiction, Classics, Horror, Business & Finance, and Biography & Memoir.
- **254 World-Famous Bestsellers** + **59 Complete Public-Domain Full-Text Novels** (via Project Gutenberg) and verified Open Library covers & sourced ratings.
- **Full Digital Reader** with Light / Sepia / Dark themes, adjustable font size, Table of Contents, page bookmarks, and auto-saved reading progress.
- **Global Search, My Library, Bookmarks & Admin Dashboard** with cover upload and full CRUD.

## Demo Accounts
- **Reader:** `reader@bookverse.app` / `Reader123!`
- **Admin:** `admin@bookverse.app` / `Admin123!`

## Local Scripts
- `npm run build` — build React + Vite frontend
- `npm run seed` — populate 1,000 unique books across 10 categories
- `npm run add-famous` — upgrade all 10 categories with famous bestsellers
- `npm run verify-db` — validate database integrity and counts
- `npm start` — run production server (API + built frontend)
