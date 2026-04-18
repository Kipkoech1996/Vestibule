// netlify/functions/visitors.js
// Handles:  GET  /api/visitors  → list all visitors
//           POST /api/visitors  → register a new visitor
// Uses Netlify DB (Neon Postgres) via @netlify/neon

import { neon } from "@netlify/neon";

const sql = neon(process.env.DATABASE_URL);

// ── Bootstrap table on cold-start ──
async function ensureTable() {
  await sql`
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
    )
  `;
}

export default async function handler(req) {
  await ensureTable();

  const method = req.method.toUpperCase();

  // ── GET — list visitors ──
  if (method === "GET") {
    try {
      const rows = await sql`
        SELECT * FROM visitors
        ORDER BY created_at DESC
        LIMIT 200
      `;
      return Response.json({ visitors: rows }, { status: 200 });
    } catch (err) {
      console.error("GET /api/visitors error:", err);
      return Response.json({ error: "Failed to fetch visitors." }, { status: 500 });
    }
  }

  // ── POST — register visitor ──
  if (method === "POST") {
    let body;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const { firstName, lastName, email, purpose } = body;

    // Basic server-side validation
    if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !purpose?.trim()) {
      return Response.json(
        { error: "firstName, lastName, email and purpose are required." },
        { status: 400 }
      );
    }

    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(email)) {
      return Response.json({ error: "Invalid email address." }, { status: 400 });
    }

    try {
      const [row] = await sql`
        INSERT INTO visitors
          (first_name, last_name, email, phone, company, purpose, host, notes)
        VALUES
          (
            ${firstName.trim()},
            ${lastName.trim()},
            ${email.trim().toLowerCase()},
            ${body.phone?.trim() || null},
            ${body.company?.trim() || null},
            ${purpose.trim()},
            ${body.host?.trim() || null},
            ${body.notes?.trim() || null}
          )
        RETURNING id, created_at
      `;

      return Response.json(
        { id: `VIS-${String(row.id).padStart(5, "0")}`, created_at: row.created_at },
        { status: 201 }
      );
    } catch (err) {
      console.error("POST /api/visitors error:", err);
      return Response.json({ error: "Failed to register visitor." }, { status: 500 });
    }
  }

  // ── Method not allowed ──
  return Response.json({ error: "Method not allowed." }, { status: 405 });
}

export const config = {
  path: "/api/visitors",
};
