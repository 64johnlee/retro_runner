import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";

const app = new Hono();

app.use("*", logger(console.log));

app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  })
);

app.get("/make-server-63f49310/health", (c) => c.json({ status: "ok" }));

// List all retros
app.get("/make-server-63f49310/retros", async (c) => {
  try {
    const retros = await kv.getByPrefix("retro:");
    return c.json(retros);
  } catch (e) {
    console.log("Error listing retros:", e);
    return c.json({ error: String(e) }, 500);
  }
});

// Find retro by invite token — must be before /:id
app.get("/make-server-63f49310/retros/token/:token", async (c) => {
  try {
    const token = c.req.param("token").toUpperCase();
    const retros = await kv.getByPrefix("retro:");
    const retro = (retros as any[]).find((r) => r?.inviteToken === token);
    if (!retro) return c.json({ error: "Not found" }, 404);
    return c.json(retro);
  } catch (e) {
    console.log("Error finding retro by token:", e);
    return c.json({ error: String(e) }, 500);
  }
});

// Get single retro
app.get("/make-server-63f49310/retros/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const retro = await kv.get(`retro:${id}`);
    if (!retro) return c.json({ error: "Not found" }, 404);
    return c.json(retro);
  } catch (e) {
    console.log("Error getting retro:", e);
    return c.json({ error: String(e) }, 500);
  }
});

// Create retro
app.post("/make-server-63f49310/retros", async (c) => {
  try {
    const retro = await c.req.json();
    if (!retro?.id) return c.json({ error: "Missing retro id" }, 400);
    await kv.set(`retro:${retro.id}`, retro);
    return c.json(retro, 201);
  } catch (e) {
    console.log("Error creating retro:", e);
    return c.json({ error: String(e) }, 500);
  }
});

// Update retro (full replace)
app.put("/make-server-63f49310/retros/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const retro = await c.req.json();
    await kv.set(`retro:${id}`, retro);
    return c.json(retro);
  } catch (e) {
    console.log("Error updating retro:", e);
    return c.json({ error: String(e) }, 500);
  }
});

// Delete retro
app.delete("/make-server-63f49310/retros/:id", async (c) => {
  try {
    const id = c.req.param("id");
    await kv.del(`retro:${id}`);
    return c.json({ ok: true });
  } catch (e) {
    console.log("Error deleting retro:", e);
    return c.json({ error: String(e) }, 500);
  }
});

Deno.serve(app.fetch);
