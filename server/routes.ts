import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { GoogleGenAI } from "@google/genai";
import { storage } from "./storage";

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
      const regions = await storage.getRegions();
      res.json(regions);
    } catch (error) {
      console.error("Error fetching regions:", error);
      res.status(500).json({ error: "Failed to fetch regions" });
    }
  });

  app.post("/api/regions", async (req, res) => {
    try {
      const region = await storage.createRegion(req.body);
      res.status(201).json(region);
    } catch (error) {
      console.error("Error creating region:", error);
      res.status(500).json({ error: "Failed to create region" });
    }
  });

  app.get("/api/discover", async (req, res) => {
    try {
      const regionId = req.query.regionId ? parseInt(req.query.regionId as string) : undefined;
      
      const [featured, trending, upcomingEvents, recentBusinesses] = await Promise.all([
        storage.getFeaturedListings(regionId),
        storage.getTrendingListings(regionId),
        storage.getUpcomingEvents(regionId, 5),
        storage.getRecentBusinesses(regionId),
      ]);

      res.json({
        featured,
        trending,
        upcomingEvents,
        recentBusinesses,
      });
    } catch (error) {
      console.error("Error fetching discover data:", error);
      res.status(500).json({ error: "Failed to fetch discover data" });
    }
  });

  app.get("/api/listings", async (req, res) => {
    try {
      const regionId = req.query.regionId ? parseInt(req.query.regionId as string) : undefined;
      const category = req.query.category as string | undefined;
      const listings = await storage.getListings(regionId, category);
      res.json(listings);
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

  app.post("/api/listings", async (req, res) => {
    try {
      const listing = await storage.createListing(req.body);
      res.status(201).json(listing);
    } catch (error) {
      console.error("Error creating listing:", error);
      res.status(500).json({ error: "Failed to create listing" });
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
      const events = await storage.getEvents(regionId, dateFilter);
      res.json(events);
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

  app.post("/api/events", async (req, res) => {
    try {
      const event = await storage.createEvent(req.body);
      res.status(201).json(event);
    } catch (error) {
      console.error("Error creating event:", error);
      res.status(500).json({ error: "Failed to create event" });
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

  app.post("/api/events/:id/rsvp", async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const { email, userId } = req.body;

      if (!email) {
        return res.status(400).json({ error: "Email required" });
      }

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
      const { regionName, interests, duration } = req.body;

      const interestsList = interests.join(", ");
      const prompt = `You are a helpful travel planning assistant for Quest, a tourism discovery app. 

Create a ${duration}-day travel itinerary for exploring ${regionName || "the local area"}. 

The traveler is interested in: ${interestsList}

Please provide a detailed day-by-day itinerary with:
- Morning, afternoon, and evening activities
- Suggested places to visit (tourism attractions)
- Restaurant and dining recommendations
- Local tips and cultural insights

Keep the response concise but informative. Format it in a readable way with clear day separators.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      });

      const content = response.text || "Unable to generate itinerary. Please try again.";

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

  const httpServer = createServer(app);
  return httpServer;
}
