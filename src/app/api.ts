import { projectId, publicAnonKey } from "/utils/supabase/info";
import type { Retro } from "./types";

const BASE = `https://${projectId}.supabase.co/functions/v1/make-server-63f49310`;

const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${publicAnonKey}`,
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { ...init, headers: { ...headers, ...init?.headers } });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`API ${init?.method ?? "GET"} ${path} → ${res.status}: ${body}`);
  }
  return res.json() as Promise<T>;
}

export async function listRetros(): Promise<Retro[]> {
  return request<Retro[]>("/retros");
}

export async function getRetro(id: string): Promise<Retro | null> {
  try {
    return await request<Retro>(`/retros/${id}`);
  } catch {
    return null;
  }
}

export async function getRetroByToken(token: string): Promise<Retro | null> {
  try {
    return await request<Retro>(`/retros/token/${token}`);
  } catch {
    return null;
  }
}

export async function createRetroOnServer(retro: Retro): Promise<void> {
  await request("/retros", { method: "POST", body: JSON.stringify(retro) });
}

export async function updateRetroOnServer(retro: Retro): Promise<void> {
  await request(`/retros/${retro.id}`, { method: "PUT", body: JSON.stringify(retro) });
}

export async function deleteRetroOnServer(id: string): Promise<void> {
  await request(`/retros/${id}`, { method: "DELETE" });
}
