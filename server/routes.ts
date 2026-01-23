import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { GoogleGenAI } from "@google/genai";
import bcrypt from "bcrypt";
import { storage } from "./storage";
import { cache, getCacheKey, CACHE_TTL } from "./cache";
import { aiRateLimiter, weatherRateLimiter, getClientIdentifier } from "./rate-limiter";
import { hasPermission, Permissions, UserRole } from "../shared/permissions";
import { validate, validators } from "./security";

const SALT_ROUNDS = 12;

const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/regions", async (req, res) => {
    try {
      const cacheKey = getCacheKey('regions');
      const cached = cache.get(cacheKey);
      if (cached) {
        return res.json(cached);
      }

      const regions = await storage.getRegions();
      cache.set(cacheKey, regions, CACHE_TTL.REGIONS);
      res.json(regions);
    } catch (error) {
      console.error("Error fetching regions:", error);
      res.status(500).json({ error: "Failed to fetch regions" });
    }
  });

  app.post("/api/regions", validate(validators.createRegion), async (req, res) => {
    try {
      const region = await storage.createRegion(req.body);
      cache.invalidatePattern('regions');
      res.status(201).json(region);
    } catch (error) {
      console.error("Error creating region:", error);
      res.status(500).json({ error: "Failed to create region" });
    }
  });

  // Admin: Get all regions (including disabled)
  app.get("/api/admin/regions", async (req, res) => {
    try {
      const regions = await storage.getRegions(true);
      res.json(regions);
    } catch (error) {
      console.error("Error fetching admin regions:", error);
      res.status(500).json({ error: "Failed to fetch regions" });
    }
  });

  // Admin: Update a region
  app.put("/api/admin/regions/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const region = await storage.updateRegion(id, req.body);
      if (!region) {
        return res.status(404).json({ error: "Region not found" });
      }
      cache.invalidatePattern('regions');
      cache.invalidatePattern('discover');
      res.json(region);
    } catch (error) {
      console.error("Error updating region:", error);
      res.status(500).json({ error: "Failed to update region" });
    }
  });

  // Admin: Toggle region disabled status
  app.patch("/api/admin/regions/:id/toggle", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const region = await storage.toggleRegionDisabled(id);
      if (!region) {
        return res.status(404).json({ error: "Region not found" });
      }
      cache.invalidatePattern('regions');
      cache.invalidatePattern('discover');
      res.json(region);
    } catch (error) {
      console.error("Error toggling region:", error);
      res.status(500).json({ error: "Failed to toggle region status" });
    }
  });

  // Admin: Delete a region
  app.delete("/api/admin/regions/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteRegion(id);
      if (!success) {
        return res.status(404).json({ error: "Region not found" });
      }
      cache.invalidatePattern('regions');
      cache.invalidatePattern('discover');
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting region:", error);
      res.status(500).json({ error: "Failed to delete region. It may have listings or events associated with it." });
    }
  });

  app.get("/api/discover", async (req, res) => {
    try {
      const regionId = req.query.regionId ? parseInt(req.query.regionId as string) : undefined;
      const cacheKey = getCacheKey('discover', regionId);
      const cached = cache.get(cacheKey);
      if (cached) {
        return res.json(cached);
      }
      
      const [featured, trending, upcomingEvents, recentBusinesses] = await Promise.all([
        storage.getFeaturedListings(regionId),
        storage.getTrendingListings(regionId),
        storage.getUpcomingEvents(regionId, 5),
        storage.getRecentBusinesses(regionId),
      ]);

      const data = {
        featured,
        trending,
        upcomingEvents,
        recentBusinesses,
      };
      
      cache.set(cacheKey, data, CACHE_TTL.DISCOVER);
      res.json(data);
    } catch (error) {
      console.error("Error fetching discover data:", error);
      res.status(500).json({ error: "Failed to fetch discover data" });
    }
  });

  app.get("/api/business-tags", async (req, res) => {
    try {
      const cacheKey = getCacheKey('business-tags');
      const cached = cache.get(cacheKey);
      if (cached) {
        return res.json(cached);
      }
      
      const tags = await storage.getBusinessTags();
      
      const grouped = tags.reduce((acc, tag) => {
        if (!acc[tag.group]) {
          acc[tag.group] = [];
        }
        acc[tag.group].push(tag);
        return acc;
      }, {} as Record<string, typeof tags>);
      
      cache.set(cacheKey, grouped, CACHE_TTL.REGIONS);
      res.json(grouped);
    } catch (error) {
      console.error("Error fetching business tags:", error);
      res.status(500).json({ error: "Failed to fetch business tags" });
    }
  });

  app.get("/api/event-tags", async (req, res) => {
    try {
      const cacheKey = getCacheKey('event-tags');
      const cached = cache.get(cacheKey);
      if (cached) {
        return res.json(cached);
      }
      
      const tags = await storage.getEventTags();
      
      const grouped = tags.reduce((acc: Record<string, any[]>, tag: any) => {
        if (!acc[tag.group]) {
          acc[tag.group] = [];
        }
        acc[tag.group].push(tag);
        return acc;
      }, {});
      
      cache.set(cacheKey, grouped, CACHE_TTL.REGIONS);
      res.json(grouped);
    } catch (error) {
      console.error("Error fetching event tags:", error);
      res.status(500).json({ error: "Failed to fetch event tags" });
    }
  });

  app.get("/api/listings", async (req, res) => {
    try {
      const regionId = req.query.regionId ? parseInt(req.query.regionId as string) : undefined;
      const category = req.query.category as string | undefined;
      const tag = req.query.tag as string | undefined;
      const page = req.query.page ? parseInt(req.query.page as string) : 1;
      const limit = Math.min(req.query.limit ? parseInt(req.query.limit as string) : 20, 100);
      
      const cacheKey = getCacheKey('listings', regionId, category, tag, page, limit);
      const cached = cache.get(cacheKey);
      if (cached) {
        return res.json(cached);
      }
      
      // Handle events category separately - query events table
      if (category === 'event') {
        const events = await storage.getEvents(regionId);
        const startIndex = (page - 1) * limit;
        const paginatedEvents = events.slice(startIndex, startIndex + limit);
        
        const data = {
          listings: paginatedEvents,
          pagination: {
            page,
            limit,
            total: events.length,
            totalPages: Math.ceil(events.length / limit),
            hasMore: startIndex + limit < events.length,
          }
        };
        
        cache.set(cacheKey, data, CACHE_TTL.LISTINGS);
        return res.json(data);
      }
      
      const listings = tag 
        ? await storage.getListingsWithTags(regionId, category, tag)
        : await storage.getListings(regionId, category);
      const startIndex = (page - 1) * limit;
      const paginatedListings = listings.slice(startIndex, startIndex + limit);
      
      const data = {
        listings: paginatedListings,
        pagination: {
          page,
          limit,
          total: listings.length,
          totalPages: Math.ceil(listings.length / limit),
          hasMore: startIndex + limit < listings.length,
        }
      };
      
      cache.set(cacheKey, data, CACHE_TTL.LISTINGS);
      res.json(data);
    } catch (error) {
      console.error("Error fetching listings:", error);
      res.status(500).json({ error: "Failed to fetch listings" });
    }
  });

  app.get("/api/listings/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const listing = await storage.getListing(id);
      
      if (!listing) {
        return res.status(404).json({ error: "Listing not found" });
      }

      await storage.incrementListingViews(id);
      const followerCount = await storage.getFollowerCount(id);

      res.json({ ...listing, followerCount });
    } catch (error) {
      console.error("Error fetching listing:", error);
      res.status(500).json({ error: "Failed to fetch listing" });
    }
  });

  app.post("/api/listings", validate(validators.createListing), async (req, res) => {
    try {
      const { userId, regionId } = req.body;
      
      if (!userId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(401).json({ error: "User not found" });
      }

      const userRole = (user.accountType || 'guest') as UserRole;
      if (!hasPermission(userRole, Permissions.CREATE_LISTING)) {
        return res.status(403).json({ error: "You don't have permission to create listings" });
      }

      if (userRole === 'business' && user.registeredRegionId && user.registeredRegionId !== regionId) {
        return res.status(403).json({ error: "Business accounts can only create listings in their registered region" });
      }

      const listing = await storage.createListing(req.body);
      cache.invalidatePattern('listings');
      cache.invalidatePattern('discover');
      res.status(201).json(listing);
    } catch (error) {
      console.error("Error creating listing:", error);
      res.status(500).json({ error: "Failed to create listing" });
    }
  });

  app.put("/api/listings/:id", async (req, res) => {
    try {
      const listingId = parseInt(req.params.id);
      const { userId, ...updates } = req.body;

      if (!userId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const listing = await storage.getListing(listingId);
      if (!listing) {
        return res.status(404).json({ error: "Listing not found" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(401).json({ error: "User not found" });
      }

      const userRole = (user.accountType || 'guest') as UserRole;
      const isOwner = listing.userId === userId;
      const isAdmin = userRole === 'admin';

      if (!isOwner && !isAdmin) {
        return res.status(403).json({ error: "You can only edit your own listings" });
      }

      if (!hasPermission(userRole, Permissions.EDIT_OWN_LISTING)) {
        return res.status(403).json({ error: "You don't have permission to edit listings" });
      }

      const updatedListing = await storage.updateListing(listingId, updates);
      cache.invalidatePattern('listings');
      cache.invalidatePattern('discover');
      res.json(updatedListing);
    } catch (error) {
      console.error("Error updating listing:", error);
      res.status(500).json({ error: "Failed to update listing" });
    }
  });

  app.delete("/api/listings/:id", async (req, res) => {
    try {
      const listingId = parseInt(req.params.id);
      const { userId } = req.body;

      if (!userId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const listing = await storage.getListing(listingId);
      if (!listing) {
        return res.status(404).json({ error: "Listing not found" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(401).json({ error: "User not found" });
      }

      const userRole = (user.accountType || 'guest') as UserRole;
      const isOwner = listing.userId === userId;
      const isAdmin = userRole === 'admin';

      if (!isOwner && !isAdmin) {
        return res.status(403).json({ error: "You can only delete your own listings" });
      }

      if (!hasPermission(userRole, Permissions.DELETE_OWN_LISTING)) {
        return res.status(403).json({ error: "You don't have permission to delete listings" });
      }

      await storage.deleteListing(listingId);
      cache.invalidatePattern('listings');
      cache.invalidatePattern('discover');
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting listing:", error);
      res.status(500).json({ error: "Failed to delete listing" });
    }
  });

  app.post("/api/listings/:id/follow", async (req, res) => {
    try {
      const listingId = parseInt(req.params.id);
      const { userId } = req.body;

      if (!userId) {
        return res.status(400).json({ error: "User ID required" });
      }

      const existingFollow = await storage.getFollow(userId, listingId);
      
      if (existingFollow) {
        await storage.deleteFollow(userId, listingId);
        res.json({ isFollowing: false });
      } else {
        await storage.createFollow({ userId, listingId });
        res.json({ isFollowing: true });
      }
    } catch (error) {
      console.error("Error toggling follow:", error);
      res.status(500).json({ error: "Failed to toggle follow" });
    }
  });

  app.get("/api/listings/:id/following", async (req, res) => {
    try {
      const listingId = parseInt(req.params.id);
      const userId = req.query.userId as string;

      if (!userId) {
        return res.json({ isFollowing: false });
      }

      const follow = await storage.getFollow(userId, listingId);
      res.json({ isFollowing: !!follow });
    } catch (error) {
      console.error("Error checking follow status:", error);
      res.status(500).json({ error: "Failed to check follow status" });
    }
  });

  app.get("/api/events", async (req, res) => {
    try {
      const regionId = req.query.regionId ? parseInt(req.query.regionId as string) : undefined;
      const dateFilter = req.query.dateFilter as string | undefined;
      const tag = req.query.tag as string | undefined;
      
      let eventsList;
      if (tag) {
        eventsList = await storage.getEventsWithTags(regionId, tag);
      } else {
        eventsList = await storage.getEvents(regionId, dateFilter);
      }
      res.json(eventsList);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ error: "Failed to fetch events" });
    }
  });

  app.get("/api/events/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const event = await storage.getEvent(id);
      
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      const rsvps = await storage.getRsvps(id);
      res.json({ ...event, rsvpCount: rsvps.length });
    } catch (error) {
      console.error("Error fetching event:", error);
      res.status(500).json({ error: "Failed to fetch event" });
    }
  });

  app.post("/api/events", validate(validators.createEvent), async (req, res) => {
    try {
      const { organizerId, regionId } = req.body;
      
      if (!organizerId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const user = await storage.getUser(organizerId);
      if (!user) {
        return res.status(401).json({ error: "User not found" });
      }

      const userRole = (user.accountType || 'guest') as UserRole;
      if (!hasPermission(userRole, Permissions.CREATE_EVENT)) {
        return res.status(403).json({ error: "You don't have permission to create events" });
      }

      if (userRole === 'business' && user.registeredRegionId && user.registeredRegionId !== regionId) {
        return res.status(403).json({ error: "Business accounts can only create events in their registered region" });
      }

      // Convert date strings to Date objects
      const eventData = {
        ...req.body,
        startDate: new Date(req.body.startDate),
        endDate: req.body.endDate ? new Date(req.body.endDate) : null,
      };

      const event = await storage.createEvent(eventData);
      cache.invalidatePattern('events');
      cache.invalidatePattern('discover');
      res.status(201).json(event);
    } catch (error) {
      console.error("Error creating event:", error);
      res.status(500).json({ error: "Failed to create event" });
    }
  });

  app.put("/api/events/:id", async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const { userId, ...updates } = req.body;

      if (!userId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const event = await storage.getEvent(eventId);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(401).json({ error: "User not found" });
      }

      const userRole = (user.accountType || 'guest') as UserRole;
      const isOwner = event.organizerId === userId;
      const isAdmin = userRole === 'admin';

      if (!isOwner && !isAdmin) {
        return res.status(403).json({ error: "You can only edit your own events" });
      }

      if (!hasPermission(userRole, Permissions.EDIT_OWN_EVENT)) {
        return res.status(403).json({ error: "You don't have permission to edit events" });
      }

      const updatedEvent = await storage.updateEvent(eventId, updates);
      cache.invalidatePattern('events');
      cache.invalidatePattern('discover');
      res.json(updatedEvent);
    } catch (error) {
      console.error("Error updating event:", error);
      res.status(500).json({ error: "Failed to update event" });
    }
  });

  app.delete("/api/events/:id", async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const { userId } = req.body;

      if (!userId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const event = await storage.getEvent(eventId);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(401).json({ error: "User not found" });
      }

      const userRole = (user.accountType || 'guest') as UserRole;
      const isOwner = event.organizerId === userId;
      const isAdmin = userRole === 'admin';

      if (!isOwner && !isAdmin) {
        return res.status(403).json({ error: "You can only delete your own events" });
      }

      if (!hasPermission(userRole, Permissions.DELETE_OWN_EVENT)) {
        return res.status(403).json({ error: "You don't have permission to delete events" });
      }

      await storage.deleteEvent(eventId);
      cache.invalidatePattern('events');
      cache.invalidatePattern('discover');
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting event:", error);
      res.status(500).json({ error: "Failed to delete event" });
    }
  });

  app.get("/api/events/:id/rsvp", async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const userId = req.query.userId as string;

      if (!userId) {
        return res.json({ isRsvped: false });
      }

      const rsvp = await storage.getRsvp(eventId, userId);
      res.json({ isRsvped: !!rsvp });
    } catch (error) {
      console.error("Error checking RSVP status:", error);
      res.status(500).json({ error: "Failed to check RSVP status" });
    }
  });

  app.post("/api/events/:id/rsvp", validate(validators.createRsvp), async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const { email, userId } = req.body;

      const existingRsvp = await storage.getRsvp(eventId, userId, email);
      if (existingRsvp) {
        return res.status(400).json({ error: "Already RSVPed" });
      }

      const rsvp = await storage.createRsvp({ eventId, email, userId });
      res.status(201).json(rsvp);
    } catch (error) {
      console.error("Error creating RSVP:", error);
      res.status(500).json({ error: "Failed to create RSVP" });
    }
  });

  app.get("/api/user/following", async (req, res) => {
    try {
      const userId = req.query.userId as string;
      if (!userId) {
        return res.json([]);
      }
      const following = await storage.getFollows(userId);
      res.json(following.map(f => f.listing));
    } catch (error) {
      console.error("Error fetching following:", error);
      res.status(500).json({ error: "Failed to fetch following" });
    }
  });

  app.get("/api/user/rsvps", async (req, res) => {
    try {
      const userId = req.query.userId as string;
      if (!userId) {
        return res.json([]);
      }
      const rsvps = await storage.getUserRsvps(userId);
      res.json(rsvps);
    } catch (error) {
      console.error("Error fetching RSVPs:", error);
      res.status(500).json({ error: "Failed to fetch RSVPs" });
    }
  });

  app.get("/api/itineraries", async (req, res) => {
    try {
      const userId = req.query.userId as string;
      if (!userId) {
        return res.json([]);
      }
      const itineraries = await storage.getItineraries(userId);
      res.json(itineraries);
    } catch (error) {
      console.error("Error fetching itineraries:", error);
      res.status(500).json({ error: "Failed to fetch itineraries" });
    }
  });

  app.post("/api/ai/generate-itinerary", async (req, res) => {
    try {
      const clientId = getClientIdentifier(req);
      const rateLimit = aiRateLimiter.isAllowed(clientId);
      
      if (!rateLimit.allowed) {
        return res.status(429).json({ 
          error: 'AI rate limit exceeded. Please wait before making another request.',
          retryAfter: Math.ceil((rateLimit.resetAt - Date.now()) / 1000)
        });
      }

      const { regionName, regionId, interests, duration } = req.body;

      // Fetch platform listings for the selected region
      let platformListings: any[] = [];
      let platformEvents: any[] = [];
      
      if (regionId) {
        const [listings, events] = await Promise.all([
          storage.getListings(regionId),
          storage.getUpcomingEvents(regionId, 10),
        ]);
        platformListings = listings;
        platformEvents = events;
      }

      // Build context from platform data
      let platformContext = "";
      
      if (platformListings.length > 0) {
        const listingsByCategory = platformListings.reduce((acc: Record<string, any[]>, listing) => {
          if (!acc[listing.category]) acc[listing.category] = [];
          acc[listing.category].push(listing);
          return acc;
        }, {});

        platformContext += "\n\nPRIORITY RECOMMENDATIONS FROM QUEST PLATFORM:\n";
        platformContext += "These are verified listings on our platform. You MUST prioritize these over general recommendations:\n\n";
        
        for (const [category, items] of Object.entries(listingsByCategory)) {
          platformContext += `${category.toUpperCase()}:\n`;
          items.slice(0, 5).forEach((item: any) => {
            platformContext += `- ${item.title}${item.address ? ` (${item.address})` : ''}${item.description ? `: ${item.description.slice(0, 100)}` : ''}\n`;
          });
          platformContext += "\n";
        }
      }

      if (platformEvents.length > 0) {
        platformContext += "UPCOMING EVENTS:\n";
        platformEvents.slice(0, 5).forEach((event: any) => {
          const eventDate = new Date(event.startDate).toLocaleDateString('en-NG', { weekday: 'long', month: 'long', day: 'numeric' });
          platformContext += `- ${event.title} on ${eventDate}${event.address ? ` at ${event.address}` : ''}\n`;
        });
        platformContext += "\n";
      }

      const interestsList = interests.join(", ");
      const prompt = `You are a friendly local guide helping someone plan their trip to ${regionName || "Nigeria"}. Write in a warm, conversational tone like you're chatting with a friend.

Create a ${duration}-day itinerary for someone interested in: ${interestsList}
${platformContext}
IMPORTANT: You MUST prioritize and include the Quest platform listings and events shown above in your recommendations. Only suggest places outside our platform if there are gaps in the itinerary that our listings cannot fill.

When mentioning a Quest platform listing, naturally weave it into the itinerary. For example: "Head to [Platform Listing Name] - it's one of our top-rated spots for [activity]."

Important formatting rules:
- Do NOT use asterisks, bullet points, or markdown formatting
- Use simple paragraph breaks and numbered days
- Write naturally, like you're telling a friend about the best spots
- Be specific with place names and practical details
- Include insider tips that only locals would know

Structure each day like this:
Day 1
Start your morning at [place] where you can [activity]. The best time to visit is [time]. For lunch, head to [restaurant] - their [dish] is amazing. In the afternoon, explore [attraction]. End your evening at [spot] for dinner.

Keep it personal and enthusiastic but practical. Focus on real experiences, not generic tourism advice.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      });

      let content = response.text || "Unable to generate itinerary. Please try again.";
      
      // Clean up any remaining asterisks or markdown formatting
      content = content
        .replace(/\*\*/g, '')
        .replace(/\*/g, '')
        .replace(/^#+\s*/gm, '')
        .replace(/^[-•]\s*/gm, '')
        .trim();

      res.json({ content });
    } catch (error) {
      console.error("Error generating itinerary:", error);
      res.status(500).json({ error: "Failed to generate itinerary" });
    }
  });

  app.post("/api/itineraries", async (req, res) => {
    try {
      const itinerary = await storage.createItinerary(req.body);
      res.status(201).json(itinerary);
    } catch (error) {
      console.error("Error creating itinerary:", error);
      res.status(500).json({ error: "Failed to create itinerary" });
    }
  });

  app.delete("/api/itineraries/:id", async (req, res) => {
    try {
      const itineraryId = parseInt(req.params.id);
      const { userId } = req.body;

      if (!userId) {
        return res.status(400).json({ error: "User ID required" });
      }

      const itinerary = await storage.getItinerary(itineraryId);
      if (!itinerary) {
        return res.status(404).json({ error: "Itinerary not found" });
      }

      if (itinerary.userId !== userId) {
        return res.status(403).json({ error: "Not authorized to delete this itinerary" });
      }

      await storage.deleteItinerary(itineraryId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting itinerary:", error);
      res.status(500).json({ error: "Failed to delete itinerary" });
    }
  });

  // Nigerian state coordinates for weather lookup
  const stateCoordinates: Record<string, { lat: number; lon: number }> = {
    "Lagos": { lat: 6.5244, lon: 3.3792 },
    "Abuja": { lat: 9.0579, lon: 7.4951 },
    "Cross River": { lat: 5.9631, lon: 8.3300 },
    "Osun": { lat: 7.5629, lon: 4.5200 },
    "Plateau": { lat: 9.2182, lon: 9.5175 },
    "Bauchi": { lat: 10.3158, lon: 9.8442 },
    "Kano": { lat: 12.0022, lon: 8.5920 },
    "Rivers": { lat: 4.8156, lon: 7.0498 },
    "Ogun": { lat: 6.9098, lon: 3.2584 },
    "Oyo": { lat: 7.8519, lon: 3.9308 },
    "Kaduna": { lat: 10.5264, lon: 7.4388 },
    "Enugu": { lat: 6.4584, lon: 7.5464 },
    "Anambra": { lat: 6.2209, lon: 6.9370 },
    "Edo": { lat: 6.3350, lon: 5.6037 },
    "Delta": { lat: 5.7040, lon: 5.9339 },
    "Kwara": { lat: 8.4799, lon: 4.5418 },
    "Benue": { lat: 7.3369, lon: 8.7404 },
  };

  app.get("/api/weather", async (req, res) => {
    try {
      const clientId = getClientIdentifier(req);
      const rateLimit = weatherRateLimiter.isAllowed(clientId);
      
      if (!rateLimit.allowed) {
        return res.status(429).json({ error: 'Weather rate limit exceeded' });
      }

      const regionName = req.query.region as string;
      
      const cacheKey = getCacheKey('weather', regionName || 'Lagos');
      const cached = cache.get(cacheKey);
      if (cached) {
        return res.json(cached);
      }
      
      // Default to Lagos if no region specified
      const coords = stateCoordinates[regionName] || stateCoordinates["Lagos"];
      
      // Use Open-Meteo free weather API (no API key required)
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,weather_code&timezone=Africa/Lagos`;
      
      const response = await fetch(weatherUrl);
      const data = await response.json();
      
      if (!data.current) {
        return res.status(500).json({ error: "Weather data unavailable" });
      }

      // Map weather codes to conditions and icons
      const weatherCode = data.current.weather_code;
      let condition = "Clear";
      let icon = "sun";
      
      if (weatherCode === 0) {
        condition = "Clear Sky";
        icon = "sun";
      } else if (weatherCode >= 1 && weatherCode <= 3) {
        condition = "Partly Cloudy";
        icon = "cloud";
      } else if (weatherCode >= 45 && weatherCode <= 48) {
        condition = "Foggy";
        icon = "cloud";
      } else if (weatherCode >= 51 && weatherCode <= 55) {
        condition = "Drizzle";
        icon = "cloud-drizzle";
      } else if (weatherCode >= 61 && weatherCode <= 67) {
        condition = "Rainy";
        icon = "cloud-rain";
      } else if (weatherCode >= 80 && weatherCode <= 82) {
        condition = "Showers";
        icon = "cloud-rain";
      } else if (weatherCode >= 95 && weatherCode <= 99) {
        condition = "Thunderstorm";
        icon = "cloud-lightning";
      } else {
        condition = "Cloudy";
        icon = "cloud";
      }

      const weatherData = {
        temperature: Math.round(data.current.temperature_2m),
        condition,
        icon,
        region: regionName || "Lagos",
      };
      
      cache.set(cacheKey, weatherData, CACHE_TTL.WEATHER);
      res.json(weatherData);
    } catch (error) {
      console.error("Error fetching weather:", error);
      res.status(500).json({ error: "Failed to fetch weather data" });
    }
  });

  app.get("/api/health", async (req, res) => {
    try {
      const cacheStats = cache.getStats();
      res.json({
        status: "healthy",
        timestamp: new Date().toISOString(),
        cache: cacheStats,
        uptime: process.uptime(),
      });
    } catch (error) {
      res.status(500).json({ status: "unhealthy", error: String(error) });
    }
  });

  // User authentication routes
  app.post("/api/auth/login", validate(validators.login), async (req, res) => {
    try {
      const { username, password } = req.body;
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      
      const isValidPassword = user.password.startsWith('$2')
        ? await bcrypt.compare(password, user.password)
        : user.password === password;
        
      if (!isValidPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.post("/api/auth/register", validate(validators.register), async (req, res) => {
    try {
      const { username, password, displayName, accountType, registeredRegionId } = req.body;
      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ error: "Username already taken" });
      }
      
      const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
      
      const user = await storage.createUser({
        username,
        password: hashedPassword,
        displayName: displayName || username,
        accountType: accountType || "individual",
        registeredRegionId: registeredRegionId || null,
      });
      const { password: _, ...userWithoutPassword } = user;
      res.status(201).json(userWithoutPassword);
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ error: "Registration failed" });
    }
  });

  // Admin: Get platform statistics
  app.get("/api/admin/stats", async (req, res) => {
    try {
      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  // Admin: Get all users
  app.get("/api/admin/users", async (req, res) => {
    try {
      const usersList = await storage.getAllUsers();
      res.json(usersList);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  // Admin: Update user role
  app.patch("/api/admin/users/:id/role", async (req, res) => {
    try {
      const userId = req.params.id;
      const { accountType } = req.body;
      
      if (!accountType || !['individual', 'business', 'admin'].includes(accountType)) {
        return res.status(400).json({ error: "Invalid account type" });
      }

      const user = await storage.updateUserRole(userId, accountType);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ error: "Failed to update user role" });
    }
  });

  // Admin: Get all listings for moderation
  app.get("/api/admin/listings", async (req, res) => {
    try {
      const allListings = await storage.getAllListingsForAdmin();
      res.json(allListings);
    } catch (error) {
      console.error("Error fetching admin listings:", error);
      res.status(500).json({ error: "Failed to fetch listings" });
    }
  });

  // Admin: Verify a listing
  app.patch("/api/admin/listings/:id/verify", async (req, res) => {
    try {
      const listingId = parseInt(req.params.id);
      const listing = await storage.toggleListingVerified(listingId);
      if (!listing) {
        return res.status(404).json({ error: "Listing not found" });
      }
      cache.invalidatePattern('listings');
      cache.invalidatePattern('discover');
      res.json(listing);
    } catch (error) {
      console.error("Error verifying listing:", error);
      res.status(500).json({ error: "Failed to verify listing" });
    }
  });

  // Admin: Feature a listing
  app.patch("/api/admin/listings/:id/feature", async (req, res) => {
    try {
      const listingId = parseInt(req.params.id);
      const listing = await storage.toggleListingFeatured(listingId);
      if (!listing) {
        return res.status(404).json({ error: "Listing not found" });
      }
      cache.invalidatePattern('listings');
      cache.invalidatePattern('discover');
      res.json(listing);
    } catch (error) {
      console.error("Error featuring listing:", error);
      res.status(500).json({ error: "Failed to feature listing" });
    }
  });

  // Admin: Get all events for moderation
  app.get("/api/admin/events", async (req, res) => {
    try {
      const allEvents = await storage.getAllEventsForAdmin();
      res.json(allEvents);
    } catch (error) {
      console.error("Error fetching admin events:", error);
      res.status(500).json({ error: "Failed to fetch events" });
    }
  });

  // Admin: Verify an event (adds isVerified flag)
  app.patch("/api/admin/events/:id/verify", async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const event = await storage.toggleEventVerified(eventId);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }
      cache.invalidatePattern('events');
      cache.invalidatePattern('discover');
      res.json(event);
    } catch (error) {
      console.error("Error verifying event:", error);
      res.status(500).json({ error: "Failed to verify event" });
    }
  });

  // Admin: Feature an event
  app.patch("/api/admin/events/:id/feature", async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const event = await storage.toggleEventFeatured(eventId);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }
      cache.invalidatePattern('events');
      cache.invalidatePattern('discover');
      res.json(event);
    } catch (error) {
      console.error("Error featuring event:", error);
      res.status(500).json({ error: "Failed to feature event" });
    }
  });

  // Business Analytics: Get analytics for a business user
  app.get("/api/business/analytics", async (req, res) => {
    try {
      const userId = req.query.userId as string;
      if (!userId) {
        return res.status(400).json({ error: "User ID required" });
      }

      const analytics = await storage.getBusinessAnalytics(userId);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching business analytics:", error);
      res.status(500).json({ error: "Failed to fetch analytics" });
    }
  });

  // Business Analytics: Get detailed listing stats
  app.get("/api/business/listings-stats", async (req, res) => {
    try {
      const userId = req.query.userId as string;
      if (!userId) {
        return res.status(400).json({ error: "User ID required" });
      }

      const stats = await storage.getBusinessListingsStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching listing stats:", error);
      res.status(500).json({ error: "Failed to fetch listing stats" });
    }
  });

  // Business Analytics: Get detailed event stats with RSVPs
  app.get("/api/business/events-stats", async (req, res) => {
    try {
      const userId = req.query.userId as string;
      if (!userId) {
        return res.status(400).json({ error: "User ID required" });
      }

      const stats = await storage.getBusinessEventsStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching event stats:", error);
      res.status(500).json({ error: "Failed to fetch event stats" });
    }
  });

  // Business Analytics: Export RSVPs as CSV
  app.get("/api/business/export-rsvps", async (req, res) => {
    try {
      const userId = req.query.userId as string;
      const eventId = req.query.eventId ? parseInt(req.query.eventId as string) : undefined;
      
      if (!userId) {
        return res.status(400).json({ error: "User ID required" });
      }

      const rsvps = await storage.getBusinessRsvpsForExport(userId, eventId);
      
      // Generate CSV
      const headers = ["Event Title", "Event Date", "Attendee Email", "RSVP Date"];
      const csvRows = [headers.join(",")];
      
      for (const rsvp of rsvps) {
        const row = [
          `"${rsvp.eventTitle?.replace(/"/g, '""') || ''}"`,
          rsvp.eventDate ? new Date(rsvp.eventDate).toLocaleDateString() : '',
          `"${rsvp.email?.replace(/"/g, '""') || ''}"`,
          rsvp.createdAt ? new Date(rsvp.createdAt).toLocaleDateString() : '',
        ];
        csvRows.push(row.join(","));
      }
      
      const csv = csvRows.join("\n");
      
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="rsvps-${Date.now()}.csv"`);
      res.send(csv);
    } catch (error) {
      console.error("Error exporting RSVPs:", error);
      res.status(500).json({ error: "Failed to export RSVPs" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
