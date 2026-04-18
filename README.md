# 🏛️ VESTIBULE — Visitor Registration System

A polished visitor registration website built with vanilla HTML/CSS/JS on the frontend and Netlify Functions + Netlify DB (Neon Postgres) on the backend.

---

## Features

- **Register visitors** with name, email, phone, company, purpose, host, and notes
- **Live visitor log** with search, stats bar, and auto-refresh
- **Serverless backend** via Netlify Functions (no server to manage)
- **Persistent storage** via Netlify DB (Neon serverless Postgres)
- Fully responsive — works on mobile and desktop

---

## Project Structure

```
visitor-registration/
├── index.html                    # Main page (register + log tabs)
├── style.css                     # All styles
├── app.js                        # Frontend JS
├── netlify.toml                  # Netlify config (functions path, redirects)
├── package.json                  # Node dependencies
└── netlify/
    └── functions/
        └── visitors.js           # Serverless API (GET + POST /api/visitors)
```

---

## Deployment to Netlify

### Step 1 — Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
gh repo create visitor-registration --public --source=. --push
# or push to your existing GitHub/GitLab repo
```

### Step 2 — Create a new Netlify site

1. Go to [app.netlify.com](https://app.netlify.com)
2. Click **Add new site → Import an existing project**
3. Connect your GitHub repo
4. Build settings are auto-detected from `netlify.toml`:
   - **Publish directory:** `.`
   - **Functions directory:** `netlify/functions`
5. Click **Deploy site**

### Step 3 — Enable Netlify DB

1. In your Netlify site dashboard, go to **Extensions**
2. Search for **Neon** (or go to the **Database** tab)
3. Click **Enable Netlify DB**
4. Netlify automatically provisions a Neon Postgres database and sets the `DATABASE_URL` environment variable

That's it — the table is created automatically on the first request.

---

## Local Development

### Prerequisites
- Node.js 18+
- Netlify CLI: `npm install -g netlify-cli`

### Setup

```bash
# Install dependencies
npm install

# Link to your Netlify site (to get DATABASE_URL)
netlify link

# Pull environment variables (including DATABASE_URL)
netlify env:pull .env

# Run locally
netlify dev
```

The site will be available at `http://localhost:8888`.

---

## API Reference

### `GET /api/visitors`
Returns the 200 most recent visitor records.

**Response:**
```json
{
  "visitors": [
    {
      "id": 1,
      "first_name": "Ada",
      "last_name": "Lovelace",
      "email": "ada@example.com",
      "phone": "+1 555 000 0000",
      "company": "Analytical Engine Co.",
      "purpose": "meeting",
      "host": "Charles Babbage",
      "notes": null,
      "created_at": "2025-01-01T09:00:00.000Z"
    }
  ]
}
```

### `POST /api/visitors`
Register a new visitor.

**Request body:**
```json
{
  "firstName": "Ada",
  "lastName": "Lovelace",
  "email": "ada@example.com",
  "phone": "+1 555 000 0000",
  "company": "Analytical Engine Co.",
  "purpose": "meeting",
  "host": "Charles Babbage",
  "notes": "Optional notes"
}
```

**Required fields:** `firstName`, `lastName`, `email`, `purpose`

**Response (201):**
```json
{
  "id": "VIS-00001",
  "created_at": "2025-01-01T09:00:00.000Z"
}
```

---

## Database Schema

```sql
CREATE TABLE IF NOT EXISTS visitors (
  id          SERIAL PRIMARY KEY,
  first_name  TEXT NOT NULL,
  last_name   TEXT NOT NULL,
  email       TEXT NOT NULL,
  phone       TEXT,
  company     TEXT,
  purpose     TEXT NOT NULL,
  host        TEXT,
  notes       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

The table is created automatically on first request if it doesn't exist.

---

## Customization

- **Brand name:** Change `VESTIBULE` in `index.html` and the `◈` logo mark
- **Colors:** Edit CSS variables at the top of `style.css`
- **Purpose options:** Add/remove `<option>` tags in the `#purpose` select
- **Fields:** Add columns to the `CREATE TABLE` statement in `visitors.js` and corresponding form fields in `index.html`
- **Record limit:** Change `LIMIT 200` in the GET query to fetch more/fewer records
