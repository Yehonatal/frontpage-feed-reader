import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { userPreference } from "@/lib/schema";
import { getAuthUser } from "@/lib/auth-helper";
import { eq } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const prefs = await db
      .select()
      .from(userPreference)
      .where(eq(userPreference.userId, user.id))
      .limit(1);

    if (prefs.length === 0) {
      // Return default preferences
      const defaultPrefs = {
        userId: user.id,
        layout: "standard",
        refreshInterval: 3600,
        theme: "system",
        fontSize: "medium",
        lineHeight: "normal",
        fontFamily: "sans",
        dyslexicFont: false,
        reducedMotion: false,
        highContrast: false,
      };
      
      // Save them in DB optimistically
      await db.insert(userPreference).values(defaultPrefs).onConflictDoNothing();
      return NextResponse.json(defaultPrefs);
    }

    return NextResponse.json(prefs[0]);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const updateData = {
      layout: body.layout,
      refreshInterval: body.refreshInterval,
      theme: body.theme,
      fontSize: body.fontSize,
      lineHeight: body.lineHeight,
      fontFamily: body.fontFamily,
      dyslexicFont: body.dyslexicFont,
      reducedMotion: body.reducedMotion,
      highContrast: body.highContrast,
    };

    // Filter out undefined fields
    Object.keys(updateData).forEach(
      (key) => (updateData as any)[key] === undefined && delete (updateData as any)[key]
    );

    await db
      .insert(userPreference)
      .values({ userId: user.id, ...updateData } as any)
      .onConflictDoUpdate({
        target: userPreference.userId,
        set: updateData,
      });

    return NextResponse.json({ success: true, preferences: updateData });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
