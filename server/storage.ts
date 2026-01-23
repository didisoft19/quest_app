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
  media,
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
  type Media,
  type InsertMedia,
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

  // Admin methods
  async getAdminStats(): Promise<{
    totalUsers: number;
    totalListings: number;
    totalEvents: number;
    totalRegions: number;
    pendingVerification: number;
    featuredListings: number;
  }> {
    const [userCount] = await db.select({ count: sql<number>`count(*)` }).from(users);
    const [listingCount] = await db.select({ count: sql<number>`count(*)` }).from(listings);
    const [eventCount] = await db.select({ count: sql<number>`count(*)` }).from(events);
    const [regionCount] = await db.select({ count: sql<number>`count(*)` }).from(regions);
    const [pendingCount] = await db.select({ count: sql<number>`count(*)` }).from(listings).where(eq(listings.isVerified, false));
    const [featuredCount] = await db.select({ count: sql<number>`count(*)` }).from(listings).where(eq(listings.isFeatured, true));

    return {
      totalUsers: Number(userCount.count) || 0,
      totalListings: Number(listingCount.count) || 0,
      totalEvents: Number(eventCount.count) || 0,
      totalRegions: Number(regionCount.count) || 0,
      pendingVerification: Number(pendingCount.count) || 0,
      featuredListings: Number(featuredCount.count) || 0,
    };
  }

  async getAllUsers(): Promise<any[]> {
    return db
      .select({
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        accountType: users.accountType,
        registeredRegionId: users.registeredRegionId,
        registeredRegionName: regions.name,
        createdAt: users.createdAt,
      })
      .from(users)
      .leftJoin(regions, eq(users.registeredRegionId, regions.id))
      .orderBy(desc(users.createdAt));
  }

  async updateUserRole(userId: string, accountType: string): Promise<User | undefined> {
    const [updated] = await db.update(users).set({ accountType }).where(eq(users.id, userId)).returning();
    return updated || undefined;
  }

  async getAllListingsForAdmin(): Promise<any[]> {
    return db
      .select({
        id: listings.id,
        title: listings.title,
        category: listings.category,
        regionName: regions.name,
        isVerified: listings.isVerified,
        isFeatured: listings.isFeatured,
        createdAt: listings.createdAt,
        userId: listings.userId,
      })
      .from(listings)
      .leftJoin(regions, eq(listings.regionId, regions.id))
      .orderBy(desc(listings.createdAt));
  }

  async toggleListingVerified(id: number): Promise<Listing | undefined> {
    const listing = await this.getListing(id);
    if (!listing) return undefined;
    const [updated] = await db.update(listings).set({ isVerified: !listing.isVerified }).where(eq(listings.id, id)).returning();
    return updated || undefined;
  }

  async toggleListingFeatured(id: number): Promise<Listing | undefined> {
    const listing = await this.getListing(id);
    if (!listing) return undefined;
    const [updated] = await db.update(listings).set({ isFeatured: !listing.isFeatured }).where(eq(listings.id, id)).returning();
    return updated || undefined;
  }

  async getAllEventsForAdmin(): Promise<any[]> {
    return db
      .select({
        id: events.id,
        title: events.title,
        regionName: regions.name,
        isFeatured: events.isFeatured,
        createdAt: events.createdAt,
      })
      .from(events)
      .leftJoin(regions, eq(events.regionId, regions.id))
      .orderBy(desc(events.createdAt));
  }

  async toggleEventVerified(id: number): Promise<Event | undefined> {
    // Events don't have isVerified field, but we can add it for future use
    // For now, just return the event as-is
    const event = await this.getEvent(id);
    return event;
  }

  async toggleEventFeatured(id: number): Promise<Event | undefined> {
    const event = await this.getEvent(id);
    if (!event) return undefined;
    const [updated] = await db.update(events).set({ isFeatured: !event.isFeatured }).where(eq(events.id, id)).returning();
    return updated || undefined;
  }

  // Business Analytics Methods
  async getBusinessAnalytics(userId: string): Promise<{
    totalListings: number;
    totalEvents: number;
    totalViews: number;
    totalFollowers: number;
    totalRsvps: number;
    verifiedListings: number;
    featuredContent: number;
  }> {
    // Get listing stats
    const userListings = await db.select().from(listings).where(eq(listings.userId, userId));
    const listingIds = userListings.map(l => l.id);
    
    const totalViews = userListings.reduce((sum, l) => sum + (l.viewCount || 0), 0);
    const verifiedListings = userListings.filter(l => l.isVerified).length;
    const featuredListings = userListings.filter(l => l.isFeatured).length;

    // Get follower count
    let totalFollowers = 0;
    if (listingIds.length > 0) {
      const followerCounts = await db
        .select({ count: sql<number>`count(*)` })
        .from(follows)
        .where(inArray(follows.listingId, listingIds));
      totalFollowers = Number(followerCounts[0]?.count) || 0;
    }

    // Get event stats
    const userEvents = await db.select().from(events).where(eq(events.organizerId, userId));
    const eventIds = userEvents.map(e => e.id);
    const featuredEvents = userEvents.filter(e => e.isFeatured).length;

    // Get RSVP count
    let totalRsvps = 0;
    if (eventIds.length > 0) {
      const rsvpCounts = await db
        .select({ count: sql<number>`count(*)` })
        .from(rsvps)
        .where(inArray(rsvps.eventId, eventIds));
      totalRsvps = Number(rsvpCounts[0]?.count) || 0;
    }

    return {
      totalListings: userListings.length,
      totalEvents: userEvents.length,
      totalViews,
      totalFollowers,
      totalRsvps,
      verifiedListings,
      featuredContent: featuredListings + featuredEvents,
    };
  }

  async getBusinessListingsStats(userId: string): Promise<any[]> {
    const userListings = await db
      .select({
        id: listings.id,
        title: listings.title,
        category: listings.category,
        viewCount: listings.viewCount,
        isVerified: listings.isVerified,
        isFeatured: listings.isFeatured,
        createdAt: listings.createdAt,
        regionName: regions.name,
      })
      .from(listings)
      .leftJoin(regions, eq(listings.regionId, regions.id))
      .where(eq(listings.userId, userId))
      .orderBy(desc(listings.viewCount));

    // Get follower counts for each listing
    const listingIds = userListings.map(l => l.id);
    const followerData = listingIds.length > 0 
      ? await db
          .select({
            listingId: follows.listingId,
            count: sql<number>`count(*)`,
          })
          .from(follows)
          .where(inArray(follows.listingId, listingIds))
          .groupBy(follows.listingId)
      : [];

    const followerMap = new Map(followerData.map(f => [f.listingId, Number(f.count)]));

    return userListings.map(l => ({
      ...l,
      followerCount: followerMap.get(l.id) || 0,
    }));
  }

  async getBusinessEventsStats(userId: string): Promise<any[]> {
    const userEvents = await db
      .select({
        id: events.id,
        title: events.title,
        startDate: events.startDate,
        endDate: events.endDate,
        isFeatured: events.isFeatured,
        createdAt: events.createdAt,
        regionName: regions.name,
      })
      .from(events)
      .leftJoin(regions, eq(events.regionId, regions.id))
      .where(eq(events.organizerId, userId))
      .orderBy(desc(events.startDate));

    // Get RSVP counts for each event
    const eventIds = userEvents.map(e => e.id);
    const rsvpData = eventIds.length > 0
      ? await db
          .select({
            eventId: rsvps.eventId,
            count: sql<number>`count(*)`,
          })
          .from(rsvps)
          .where(inArray(rsvps.eventId, eventIds))
          .groupBy(rsvps.eventId)
      : [];

    const rsvpMap = new Map(rsvpData.map(r => [r.eventId, Number(r.count)]));

    return userEvents.map(e => ({
      ...e,
      rsvpCount: rsvpMap.get(e.id) || 0,
    }));
  }

  async getBusinessRsvpsForExport(userId: string, eventId?: number): Promise<any[]> {
    // First get user's events
    const userEvents = await db.select().from(events).where(eq(events.organizerId, userId));
    let eventIds = userEvents.map(e => e.id);

    if (eventId) {
      // Filter to specific event if provided (and verify ownership)
      if (!eventIds.includes(eventId)) {
        return []; // User doesn't own this event
      }
      eventIds = [eventId];
    }

    if (eventIds.length === 0) {
      return [];
    }

    const eventRsvps = await db
      .select({
        email: rsvps.email,
        createdAt: rsvps.createdAt,
        eventTitle: events.title,
        eventDate: events.startDate,
      })
      .from(rsvps)
      .innerJoin(events, eq(rsvps.eventId, events.id))
      .where(inArray(rsvps.eventId, eventIds))
      .orderBy(desc(rsvps.createdAt));

    return eventRsvps;
  }

  async createMedia(mediaData: InsertMedia): Promise<Media> {
    const [newMedia] = await db.insert(media).values(mediaData).returning();
    return newMedia;
  }

  async getMedia(id: number): Promise<Media | undefined> {
    const [result] = await db.select().from(media).where(eq(media.id, id));
    return result;
  }

  async getMediaByKey(key: string): Promise<Media | undefined> {
    const [result] = await db.select().from(media).where(eq(media.key, key));
    return result;
  }

  async deleteMedia(id: number): Promise<void> {
    await db.delete(media).where(eq(media.id, id));
  }

  async getMediaForEntity(entityType: string, entityId: number): Promise<Media[]> {
    return db.select().from(media).where(
      and(eq(media.entityType, entityType), eq(media.entityId, entityId))
    );
  }
}

export const storage = new DatabaseStorage();
