import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { category } from "@/lib/schema";
import { getAuthUser } from "@/lib/auth-helper";
import { eq, and, asc } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const categories = await db
      .select()
      .from(category)
      .where(eq(category.userId, user.id))
      .orderBy(asc(category.order));

    return NextResponse.json(categories);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { name, order } = await req.json();
    if (!name) {
      return NextResponse.json({ error: "Category name is required" }, { status: 400 });
    }

    const id = crypto.randomUUID();
    const newCategory = {
      id,
      userId: user.id,
      name,
      order: typeof order === "number" ? order : 0,
      createdAt: new Date(),
    };

    await db.insert(category).values(newCategory);
    return NextResponse.json(newCategory);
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
    const { categories } = await req.json() as { categories: Array<{ id: string; name: string; order: number }> };
    
    // Batch update the categories ordering / names
    for (const cat of categories) {
      await db
        .update(category)
        .set({ order: cat.order, name: cat.name })
        .where(and(eq(category.id, cat.id), eq(category.userId, user.id)));
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
