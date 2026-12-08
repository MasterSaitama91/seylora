import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { brand } from "@/config/brand";
export async function POST() {
  await destroySession();
  return NextResponse.redirect(new URL("/", brand.domain), { status: 303 });
}
