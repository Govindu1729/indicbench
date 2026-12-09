import { NextResponse } from 'next/server';

/**
 * Minimal health check.
 *
 * Deliberately returns only a liveness signal — no environment variable
 * presence, no platform details. Database connectivity is checked at
 * /api/db-check (which is itself sanitized). Audited 2026-12-09: the
 * previous version leaked env-var presence status.
 */
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
}