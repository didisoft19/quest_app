import {
  users,
  regions,
  listings,
  events,
  rsvps,
  follows,
  itineraries,
  businessTags,
  eventTags,
  type User,
  type InsertUser,
  type Region,
  type InsertRegion,
  type Listing,
  type InsertListing,
  type Event,
  type InsertEvent,
  type Rsvp,
  type InsertRsvp,
  type Follow,
  type InsertFollow,
  type Itinerary,
  type InsertItinerary,
  type BusinessTag,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, sql, inArray } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  getRegions(includeDisabled?: boolean): Promise<Region[]>;
  getRegion(id: number): Promise<Region | undefined>;
  createRegion(region: InsertRegion): Promise<Region>;
  updateRegion(id: number, updates: Partial<InsertRegion>): Promise<Region | undefined>;
  deleteRegion(id: number): Promise<boolean>;
  toggleRegionDisabled(id: number): Promise<Region | undefined>;

  getListings(regionId?: number, category?: string): Promise<Listing[]>;
  getListing(id: number): Promise<Listing | undefined>;
  createListing(listing: InsertListing): Promise<Listing>;
  updateListing(id: number, updates: Partial<InsertListing>): Promise<Listing>;
  deleteListing(id: number): Promise<void>;
  getFeaturedListings(regionId?: number): Promise<Listing[]>;
  getTrendingListings(regionId?: number): Promise<Listing[]>;
  getRecentBusinesses(regionId?: number): Promise<Listing[]>;
  incrementListingViews(id: number): Promise<void>;

  getEvents(regionId?: number, dateFilter?: string): Promise<any[]>;
  getEvent(id: number): Promise<Event | undefined>;
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: number, updates: Partial<InsertEvent>): Promise<Event>;
  deleteEvent(id: number): Promise<void>;
  getUpcomingEvents(regionId?: number, limit?: number): Promise<any[]>;

  getRsvps(eventId: number): Promise<Rsvp[]>;
  getRsvp(eventId: number, userId?: string, email?: string): Promise<Rsvp | undefined>;
  createRsvp(rsvp: InsertRsvp): Promise<Rsvp>;
  getUserRsvps(userId: string): Promise<any[]>;

  getFollows(userId: string): Promise<any[]>;
  getFollow(userId: string, listingId: number): Promise<Follow | undefined>;
  createFollow(follow: InsertFollow): Promise<Follow>;
  deleteFollow(userId: string, listingId: number): Promise<void>;
  getFollowerCount(listingId: number): Promise<number>;

  getItineraries(userId: string): Promise<Itinerary[]>;
  getItinerary(id: number): Promise<Itinerary | undefined>;
  createItinerary(itinerary: InsertItinerary): Promise<Itinerary>;
  deleteItinerary(id: number): Promise<void>;
  
  getBusinessTags(): Promise<BusinessTag[]>;
  getListingsWithTags(regionId?: number, category?: string, tag?: string): Promise<Listing[]>;
  getEventTags(): Promise<any[]>;
  getEventsWithTags(regionId?: number, tag?: string): Promise<any[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getRegions(includeDisabled = false): Promise<Region[]> {
    if (includeDisabled) {
      return db.select().from(regions).orderBy(regions.name);
    }
    return db.select().from(regions).where(eq(regions.isDisabled, false)).orderBy(regions.name);
  }

  async getRegion(id: number): Promise<Region | undefined> {
    const [region] = await db.select().from(regions).where(eq(regions.id, id));
    return region || undefined;
  }

  async createRegion(region: InsertRegion): Promise<Region> {
    const [created] = await db.insert(regions).values(region).returning();
    return created;
  }

  async updateRegion(id: number, updates: Partial<InsertRegion>): Promise<Region | undefined> {
    const [updated] = await db.update(regions).set(updates).where(eq(regions.id, id)).returning();
    return updated || undefined;
  }

  async deleteRegion(id: number): Promise<boolean> {
    const result = await db.delete(regions).where(eq(regions.id, id)).returning();
    return result.length > 0;
  }

  async toggleRegionDisabled(id: number): Promise<Region | undefined> {
    const region = await this.getRegion(id);
    if (!region) return undefined;
    const [updated] = await db.update(regions).set({ isDisabled: !region.isDisabled }).where(eq(regions.id, id)).returning();
    return updated || undefined;
  }

  async getListings(regionId?: number, category?: string): Promise<Listing[]> {
    // Map frontend categories to database categories
    const getCategoryFilter = (cat: string) => {
      switch (cat) {
        case 'tourism':
          return ['attraction'];
        case 'business':
          return ['restaurant', 'hotel', 'shopping'];
        default:
          return [cat];
      }
    };

    if (category) {
      const dbCategories = getCategoryFilter(category);
      
      if (regionId) {
        return db.select().from(listings)
          .where(and(
            eq(listings.regionId, regionId),
            inArray(listings.category, dbCategories)
          ))
          .orderBy(desc(listings.createdAt));
      }
      
      return db.select().from(listings)
        .where(inArray(listings.category, dbCategories))
        .orderBy(desc(listings.createdAt));
    }
    
    if (regionId) {
      return db.select().from(listings)
        .where(eq(listings.regionId, regionId))
        .orderBy(desc(listings.createdAt));
    }
    
    return db.select().from(listings).orderBy(desc(listings.createdAt));
  }

  async getListing(id: number): Promise<Listing | undefined> {
    const [listing] = await db.select().from(listings).where(eq(listings.id, id));
    return listing || undefined;
  }

  async createListing(listing: InsertListing): Promise<Listing> {
    const [created] = await db.insert(listings).values(listing).returning();
    return created;
  }

  async updateListing(id: number, updates: Partial<InsertListing>): Promise<Listing> {
    const [updated] = await db.update(listings)
      .set(updates)
      .where(eq(listings.id, id))
      .returning();
    return updated;
  }

  async deleteListing(id: number): Promise<void> {
    await db.delete(listings).where(eq(listings.id, id));
  }

  async getFeaturedListings(regionId?: number): Promise<Listing[]> {
    if (regionId) {
      return db.select().from(listings)
        .where(and(eq(listings.isFeatured, true), eq(listings.regionId, regionId)))
        .orderBy(desc(listings.createdAt))
        .limit(5);
    }
    return db.select().from(listings)
      .where(eq(listings.isFeatured, true))
      .orderBy(desc(listings.createdAt))
      .limit(5);
  }

  async getTrendingListings(regionId?: number): Promise<Listing[]> {
    if (regionId) {
      return db.select().from(listings)
        .where(eq(listings.regionId, regionId))
        .orderBy(desc(listings.viewCount))
        .limit(10);
    }
    return db.select().from(listings)
      .orderBy(desc(listings.viewCount))
      .limit(10);
  }

  async getRecentBusinesses(regionId?: number): Promise<Listing[]> {
    if (regionId) {
      return db.select().from(listings)
        .where(and(eq(listings.category, "business"), eq(listings.regionId, regionId)))
        .orderBy(desc(listings.createdAt))
        .limit(10);
    }
    return db.select().from(listings)
      .where(eq(listings.category, "business"))
      .orderBy(desc(listings.createdAt))
      .limit(10);
  }

  async incrementListingViews(id: number): Promise<void> {
    await db.update(listings)
      .set({ viewCount: sql`${listings.viewCount} + 1` })
      .where(eq(listings.id, id));
  }

  async getEvents(regionId?: number, dateFilter?: string): Promise<any[]> {
    const now = new Date();
    let startDate = now;
    let endDate: Date | undefined;

    if (dateFilter === "today") {
      endDate = new Date(now);
      endDate.setHours(23, 59, 59, 999);
    } else if (dateFilter === "week") {
      endDate = new Date(now);
      endDate.setDate(endDate.getDate() + 7);
    } else if (dateFilter === "month") {
      endDate = new Date(now);
      endDate.setMonth(endDate.getMonth() + 1);
    }

    let baseQuery = db.select({
      id: events.id,
      title: events.title,
      description: events.description,
      regionId: events.regionId,
      listingId: events.listingId,
      organizerId: events.organizerId,
      imageUrl: events.imageUrl,
      virtualTourUrl: events.virtualTourUrl,
      address: events.address,
      latitude: events.latitude,
      longitude: events.longitude,
      startDate: events.startDate,
      endDate: events.endDate,
      isFeatured: events.isFeatured,
      createdAt: events.createdAt,
      rsvpCount: sql<number>`(SELECT COUNT(*) FROM ${rsvps} WHERE ${rsvps.eventId} = ${events.id})`,
    }).from(events);

    if (regionId && endDate) {
      return baseQuery
        .where(and(
          eq(events.regionId, regionId),
          gte(events.startDate, startDate),
          lte(events.startDate, endDate)
        ))
        .orderBy(events.startDate);
    } else if (regionId) {
      return baseQuery
        .where(and(eq(events.regionId, regionId), gte(events.startDate, startDate)))
        .orderBy(events.startDate);
    } else if (endDate) {
      return baseQuery
        .where(and(gte(events.startDate, startDate), lte(events.startDate, endDate)))
        .orderBy(events.startDate);
    }

    return baseQuery
      .where(gte(events.startDate, startDate))
      .orderBy(events.startDate);
  }

  async getEvent(id: number): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.id, id));
    return event || undefined;
  }

  async createEvent(event: InsertEvent): Promise<Event> {
    const [created] = await db.insert(events).values(event).returning();
    return created;
  }

  async updateEvent(id: number, updates: Partial<InsertEvent>): Promise<Event> {
    const [updated] = await db.update(events)
      .set(updates)
      .where(eq(events.id, id))
      .returning();
    return updated;
  }

  async deleteEvent(id: number): Promise<void> {
    await db.delete(events).where(eq(events.id, id));
  }

  async getUpcomingEvents(regionId?: number, limit: number = 5): Promise<any[]> {
    const now = new Date();
    
    const baseQuery = db.select({
      id: events.id,
      title: events.title,
      description: events.description,
      regionId: events.regionId,
      imageUrl: events.imageUrl,
      virtualTourUrl: events.virtualTourUrl,
      address: events.address,
      startDate: events.startDate,
      rsvpCount: sql<number>`(SELECT COUNT(*) FROM ${rsvps} WHERE ${rsvps.eventId} = ${events.id})`,
    }).from(events);

    if (regionId) {
      return baseQuery
        .where(and(eq(events.regionId, regionId), gte(events.startDate, now)))
        .orderBy(events.startDate)
        .limit(limit);
    }

    return baseQuery
      .where(gte(events.startDate, now))
      .orderBy(events.startDate)
      .limit(limit);
  }

  async getRsvps(eventId: number): Promise<Rsvp[]> {
    return db.select().from(rsvps).where(eq(rsvps.eventId, eventId));
  }

  async getRsvp(eventId: number, userId?: string, email?: string): Promise<Rsvp | undefined> {
    if (userId) {
      const [rsvp] = await db.select().from(rsvps)
        .where(and(eq(rsvps.eventId, eventId), eq(rsvps.userId, userId)));
      return rsvp || undefined;
    }
    if (email) {
      const [rsvp] = await db.select().from(rsvps)
        .where(and(eq(rsvps.eventId, eventId), eq(rsvps.email, email)));
      return rsvp || undefined;
    }
    return undefined;
  }

  async createRsvp(rsvp: InsertRsvp): Promise<Rsvp> {
    const [created] = await db.insert(rsvps).values(rsvp).returning();
    return created;
  }

  async getUserRsvps(userId: string): Promise<any[]> {
    return db.select({
      id: rsvps.id,
      eventId: rsvps.eventId,
      email: rsvps.email,
      createdAt: rsvps.createdAt,
      event: {
        id: events.id,
        title: events.title,
        startDate: events.startDate,
        imageUrl: events.imageUrl,
      },
    })
    .from(rsvps)
    .leftJoin(events, eq(rsvps.eventId, events.id))
    .where(eq(rsvps.userId, userId))
    .orderBy(desc(rsvps.createdAt));
  }

  async getFollows(userId: string): Promise<any[]> {
    return db.select({
      id: follows.id,
      listingId: follows.listingId,
      createdAt: follows.createdAt,
      listing: {
        id: listings.id,
        title: listings.title,
        imageUrl: listings.imageUrl,
      },
    })
    .from(follows)
    .leftJoin(listings, eq(follows.listingId, listings.id))
    .where(eq(follows.userId, userId))
    .orderBy(desc(follows.createdAt));
  }

  async getFollow(userId: string, listingId: number): Promise<Follow | undefined> {
    const [follow] = await db.select().from(follows)
      .where(and(eq(follows.userId, userId), eq(follows.listingId, listingId)));
    return follow || undefined;
  }

  async createFollow(follow: InsertFollow): Promise<Follow> {
    const [created] = await db.insert(follows).values(follow).returning();
    return created;
  }

  async deleteFollow(userId: string, listingId: number): Promise<void> {
    await db.delete(follows)
      .where(and(eq(follows.userId, userId), eq(follows.listingId, listingId)));
  }

  async getFollowerCount(listingId: number): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(follows)
      .where(eq(follows.listingId, listingId));
    return result[0]?.count || 0;
  }

  async getItineraries(userId: string): Promise<Itinerary[]> {
    return db.select().from(itineraries)
      .where(eq(itineraries.userId, userId))
      .orderBy(desc(itineraries.createdAt));
  }

  async getItinerary(id: number): Promise<Itinerary | undefined> {
    const [itinerary] = await db.select().from(itineraries).where(eq(itineraries.id, id));
    return itinerary || undefined;
  }

  async createItinerary(itinerary: InsertItinerary): Promise<Itinerary> {
    const [created] = await db.insert(itineraries).values(itinerary).returning();
    return created;
  }

  async deleteItinerary(id: number): Promise<void> {
    await db.delete(itineraries).where(eq(itineraries.id, id));
  }

  async getBusinessTags(): Promise<BusinessTag[]> {
    return db.select().from(businessTags).orderBy(businessTags.group, businessTags.name);
  }

  async getListingsWithTags(regionId?: number, category?: string, tag?: string): Promise<Listing[]> {
    const getCategoryFilter = (cat: string) => {
      switch (cat) {
        case 'tourism':
          return ['attraction'];
        case 'business':
          return ['restaurant', 'hotel', 'shopping'];
        default:
          return [cat];
      }
    };

    const conditions = [];
    
    if (regionId) {
      conditions.push(eq(listings.regionId, regionId));
    }
    
    if (category) {
      const dbCategories = getCategoryFilter(category);
      conditions.push(inArray(listings.category, dbCategories));
    }
    
    if (tag) {
      conditions.push(sql`${listings.tags} ILIKE ${'%' + tag + '%'}`);
    }
    
    if (conditions.length > 0) {
      return db.select().from(listings)
        .where(and(...conditions))
        .orderBy(desc(listings.createdAt));
    }
    
    return db.select().from(listings).orderBy(desc(listings.createdAt));
  }

  async getEventTags(): Promise<any[]> {
    return db.select().from(eventTags).orderBy(eventTags.group, eventTags.name);
  }

  async getEventsWithTags(regionId?: number, tag?: string): Promise<any[]> {
    const now = new Date();
    const conditions = [gte(events.startDate, now)];
    
    if (regionId) {
      conditions.push(eq(events.regionId, regionId));
    }
    
    if (tag) {
      conditions.push(sql`${events.tags} ILIKE ${'%' + tag + '%'}`);
    }
    
    return db
      .select({
        id: events.id,
        title: events.title,
        description: events.description,
        tags: events.tags,
        imageUrl: events.imageUrl,
        address: events.address,
        startDate: events.startDate,
        endDate: events.endDate,
        isFeatured: events.isFeatured,
        regionId: events.regionId,
        regionName: regions.name,
      })
      .from(events)
      .leftJoin(regions, eq(events.regionId, regions.id))
      .where(and(...conditions))
      .orderBy(events.startDate);
  }
}

export const storage = new DatabaseStorage();
