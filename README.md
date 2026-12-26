# 7-MAKTAB — School Website

Official website project for **7-sonli umumiy o‘rta ta’lim maktabi**.

The site brings school information, announcements, events, gallery content, and contact details together in one responsive web experience.

**Live website:** https://maktab-tizim.bekruz219.workers.dev/

## Features

- Public school website with school information and announcements
- News publishing and management
- Photo gallery
- School leadership and achievements sections
- Events and school updates
- Contact form and message management
- Private administration area
- Telegram administration bot integration

## Technology

- React 19
- TypeScript
- Vite
- Supabase
- Cloudflare Workers

## Project links

- **Live website:** https://maktab-tizim.bekruz219.workers.dev/
- **Source code:** https://github.com/bekruzbek-dev/maktab-tizim
- **Admin bot:** https://t.me/maktab_admin_7_bot

## Local development

### Requirements

- Node.js
- npm

### Install dependencies

```bash
npm install
```

### Configure environment

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Use the public publishable key only in browser-side code. Never commit private service-role keys or other secrets.

### Start development server

```bash
npm run dev
```

### Build for production

```bash
npm run build
```

## Deployment

The production site is deployed using Cloudflare Workers. Configure the required environment variables in the deployment environment before building and deploying.

## Security

- Administrative access is restricted to authorized administrators.
- Supabase Row Level Security should remain enabled for protected data.
- Private credentials must be stored as deployment secrets, never in the public repository.

## Maintainer

Developed by [@bekruzbek-dev](https://github.com/bekruzbek-dev).

---

*An ongoing school digitalization project.*
