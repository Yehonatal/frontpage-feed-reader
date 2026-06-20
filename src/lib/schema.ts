import { pgTable, text, timestamp, boolean, integer, primaryKey } from "drizzle-orm/pg-core";

// Better Auth tables
export const user = pgTable("user", {
	id: text("id").primaryKey(),
	name: text("name").notNull(),
	email: text("email").notNull().unique(),
	emailVerified: boolean("email_verified").notNull(),
	image: text("image"),
	createdAt: timestamp("created_at").notNull(),
	updatedAt: timestamp("updated_at").notNull()
});

export const session = pgTable("session", {
	id: text("id").primaryKey(),
	expiresAt: timestamp("expires_at").notNull(),
	token: text("token").notNull().unique(),
	createdAt: timestamp("created_at").notNull(),
	updatedAt: timestamp("updated_at").notNull(),
	ipAddress: text("ip_address"),
	userAgent: text("user_agent"),
	userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" })
});

export const account = pgTable("account", {
	id: text("id").primaryKey(),
	accountId: text("account_id").notNull(),
	providerId: text("provider_id").notNull(),
	userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
	accessToken: text("access_token"),
	refreshToken: text("refresh_token"),
	idToken: text("id_token"),
	accessTokenExpiresAt: timestamp("access_token_expires_at"),
	refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
	scope: text("scope"),
	password: text("password"),
	createdAt: timestamp("created_at").notNull(),
	updatedAt: timestamp("updated_at").notNull()
});

export const verification = pgTable("verification", {
	id: text("id").primaryKey(),
	identifier: text("identifier").notNull(),
	value: text("value").notNull(),
	expiresAt: timestamp("expires_at").notNull(),
	createdAt: timestamp("created_at"),
	updatedAt: timestamp("updated_at")
});

// App specific tables
export const category = pgTable("category", {
	id: text("id").primaryKey(),
	userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
	name: text("name").notNull(),
	order: integer("order").default(0).notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull()
});

export const feed = pgTable("feed", {
	id: text("id").primaryKey(),
	userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
	url: text("url").notNull(),
	title: text("title").notNull(),
	description: text("description"),
	icon: text("icon"),
	categoryId: text("category_id").references(() => category.id, { onDelete: "set null" }),
	healthStatus: text("health_status").default("active").notNull(), // 'active' | 'stale' | 'error'
	lastFetchTime: timestamp("last_fetch_time").defaultNow().notNull(),
	lastErrorMessage: text("last_error_message"),
	createdAt: timestamp("created_at").defaultNow().notNull()
});

export const feedItem = pgTable("feed_item", {
	id: text("id").primaryKey(),
	feedId: text("feed_id").notNull().references(() => feed.id, { onDelete: "cascade" }),
	userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
	title: text("title").notNull(),
	description: text("description"),
	content: text("content"),
	author: text("author"),
	url: text("url").notNull(),
	pubDate: timestamp("pub_date"),
	createdAt: timestamp("created_at").defaultNow().notNull()
});

export const readState = pgTable("read_state", {
	userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
	feedItemId: text("feed_item_id").notNull().references(() => feedItem.id, { onDelete: "cascade" }),
}, (table) => [
	primaryKey({ columns: [table.userId, table.feedItemId] })
]);

export const bookmark = pgTable("bookmark", {
	id: text("id").primaryKey(),
	userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
	feedItemId: text("feed_item_id").notNull().references(() => feedItem.id, { onDelete: "cascade" }),
	savedAt: timestamp("saved_at").defaultNow().notNull()
});

export const userPreference = pgTable("user_preference", {
	userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
	layout: text("layout").default("standard").notNull(), // 'compact' | 'standard' | 'cards' | 'split'
	refreshInterval: integer("refresh_interval").default(3600).notNull(), // in seconds, 0 for manual
	theme: text("theme").default("system").notNull(),
	fontSize: text("font_size").default("medium").notNull(),
	lineHeight: text("line_height").default("normal").notNull(),
	fontFamily: text("font_family").default("sans").notNull(),
	dyslexicFont: boolean("dyslexic_font").default(false).notNull(),
	reducedMotion: boolean("reduced_motion").default(false).notNull(),
	highContrast: boolean("high_contrast").default(false).notNull(),
});
