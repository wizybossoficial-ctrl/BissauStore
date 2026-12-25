import { NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = getSessionFromCookies();
  return NextResponse.json({ user });
}
