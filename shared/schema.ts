import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/chat";

export const users = pgTable("users", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  displayName: text("display_name"),
  avatarUrl: text("avatar_url"),
  accountType: text("account_type").default("individual").notNull(),
  selectedRegionId: integer("selected_region_id"),
  registeredRegionId: integer("registered_region_id"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const regions = pgTable("regions", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  isDisabled: boolean("is_disabled").default(false).notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const listings = pgTable("listings", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category").notNull(),
  tags: text("tags"),
  regionId: integer("region_id").notNull().references(() => regions.id),
  userId: varchar("user_id").references(() => users.id),
  imageUrl: text("image_url"),
  galleryUrls: text("gallery_urls"),
  virtualTourUrl: text("virtual_tour_url"),
  virtualTourId: text("virtual_tour_id"),
  address: text("address"),
  latitude: text("latitude"),
  longitude: text("longitude"),
  ctaButtonText: text("cta_button_text"),
  ctaButtonLink: text("cta_button_link"),
  isVerified: boolean("is_verified").default(false),
  isFeatured: boolean("is_featured").default(false),
  viewCount: integer("view_count").default(0),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const businessTags = pgTable("business_tags", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  group: text("group").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  tags: text("tags"),
  regionId: integer("region_id").notNull().references(() => regions.id),
  listingId: integer("listing_id").references(() => listings.id),
  organizerId: varchar("organizer_id").references(() => users.id),
  imageUrl: text("image_url"),
  virtualTourUrl: text("virtual_tour_url"),
  address: text("address"),
  latitude: text("latitude"),
  longitude: text("longitude"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date"),
  ctaButtonText: text("cta_button_text"),
  ctaButtonLink: text("cta_button_link"),
  isFeatured: boolean("is_featured").default(false),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const eventTags = pgTable("event_tags", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  group: text("group").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const rsvps = pgTable("rsvps", {
  id: serial("id").primaryKey(),
  eventId: integer("event_id").notNull().references(() => events.id),
  userId: varchar("user_id").references(() => users.id),
  email: text("email").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const follows = pgTable("follows", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  listingId: integer("listing_id").notNull().references(() => listings.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const itineraries = pgTable("itineraries", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  regionId: integer("region_id").references(() => regions.id),
  content: text("content").notNull(),
  interests: text("interests"),
  duration: integer("duration"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const media = pgTable("media", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  filename: text("filename").notNull(),
  mimeType: text("mime_type").notNull(),
  size: integer("size").notNull(),
  url: text("url").notNull(),
  userId: varchar("user_id").references(() => users.id),
  entityType: text("entity_type"),
  entityId: integer("entity_id"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertMediaSchema = createInsertSchema(media).omit({ id: true, createdAt: true });
export type InsertMedia = z.infer<typeof insertMediaSchema>;
export type Media = typeof media.$inferSelect;

export const usersRelations = relations(users, ({ one, many }) => ({
  selectedRegion: one(regions, {
    fields: [users.selectedRegionId],
    references: [regions.id],
  }),
  listings: many(listings),
  events: many(events),
  rsvps: many(rsvps),
  follows: many(follows),
  itineraries: many(itineraries),
}));

export const regionsRelations = relations(regions, ({ many }) => ({
  listings: many(listings),
  events: many(events),
}));

export const listingsRelations = relations(listings, ({ one, many }) => ({
  region: one(regions, {
    fields: [listings.regionId],
    references: [regions.id],
  }),
  user: one(users, {
    fields: [listings.userId],
    references: [users.id],
  }),
  events: many(events),
  follows: many(follows),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  region: one(regions, {
    fields: [events.regionId],
    references: [regions.id],
  }),
  listing: one(listings, {
    fields: [events.listingId],
    references: [listings.id],
  }),
  organizer: one(users, {
    fields: [events.organizerId],
    references: [users.id],
  }),
  rsvps: many(rsvps),
}));

export const rsvpsRelations = relations(rsvps, ({ one }) => ({
  event: one(events, {
    fields: [rsvps.eventId],
    references: [events.id],
  }),
  user: one(users, {
    fields: [rsvps.userId],
    references: [users.id],
  }),
}));

export const followsRelations = relations(follows, ({ one }) => ({
  user: one(users, {
    fields: [follows.userId],
    references: [users.id],
  }),
  listing: one(listings, {
    fields: [follows.listingId],
    references: [listings.id],
  }),
}));

export const itinerariesRelations = relations(itineraries, ({ one }) => ({
  user: one(users, {
    fields: [itineraries.userId],
    references: [users.id],
  }),
  region: one(regions, {
    fields: [itineraries.regionId],
    references: [regions.id],
  }),
}));

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  displayName: true,
  accountType: true,
  registeredRegionId: true,
});

export const insertRegionSchema = createInsertSchema(regions).pick({
  name: true,
  description: true,
  imageUrl: true,
});

export const insertListingSchema = createInsertSchema(listings).omit({
  id: true,
  createdAt: true,
  viewCount: true,
});

export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  createdAt: true,
});

export const insertRsvpSchema = createInsertSchema(rsvps).omit({
  id: true,
  createdAt: true,
});

export const insertFollowSchema = createInsertSchema(follows).omit({
  id: true,
  createdAt: true,
});

export const insertItinerarySchema = createInsertSchema(itineraries).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Region = typeof regions.$inferSelect;
export type InsertRegion = z.infer<typeof insertRegionSchema>;
export type Listing = typeof listings.$inferSelect;
export type InsertListing = z.infer<typeof insertListingSchema>;
export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type Rsvp = typeof rsvps.$inferSelect;
export type InsertRsvp = z.infer<typeof insertRsvpSchema>;
export type Follow = typeof follows.$inferSelect;
export type InsertFollow = z.infer<typeof insertFollowSchema>;
export type Itinerary = typeof itineraries.$inferSelect;
export type InsertItinerary = z.infer<typeof insertItinerarySchema>;
export type BusinessTag = typeof businessTags.$inferSelect;
