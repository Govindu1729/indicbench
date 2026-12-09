import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * Database connectivity check.
 * Returns only safe, non-sensitive status — never raw driver errors or
 * connection details.
 */
export async function GET() {
  try {
    const category = await db.benchmarkCategory.findFirst();

    return NextResponse.json({
      status: 'connected',
      database: {
        provider: 'postgresql',
        connection: 'success',
      },
      data: {
        hasCategories: !!category,
      },
    });
  } catch {
    // Do not leak internal error details (connection strings, driver errors)
    return NextResponse.json(
      {
        status: 'failed',
        error: 'Database connection failed. Check DATABASE_URL configuration.',
      },
      { status: 500 }
    );
  }
}