# Quest Mobile App

## Overview

Quest is a Nigerian-focused region-based mobile discovery platform for tourism, businesses, and events. The application helps users explore Nigerian destinations through immersive DreemVR virtual tours and AI-powered trip planning via Gemini. It serves as a trusted discovery layer connecting travelers with local tourism spots, businesses, and events across Nigeria's 36 states.

**Regions are Nigerian states** - Users select from states like Lagos, Abuja, Cross River, Osun, Plateau, Bauchi, and more to discover local content.

The platform follows an editorial/magazine aesthetic with photographic-forward design using teal primary (#1B7F79) and coral accent (#FF7A50) colors.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React Native with Expo SDK 54
- **Navigation**: React Navigation with bottom tab navigator (4 tabs: Discover, AI, Events, Profile) and native stack navigators for detail screens
- **State Management**: TanStack React Query for server state, React Context for auth and region selection
- **Styling**: Custom theming system with light/dark mode support, defined in `client/constants/theme.ts`
- **Animations**: React Native Reanimated for smooth UI interactions
- **Path Aliases**: `@/` maps to `client/`, `@shared/` maps to `shared/`

### Backend Architecture
- **Framework**: Express.js server with compression middleware
- **Database**: PostgreSQL with Drizzle ORM and optimized indexes
- **Schema Location**: `shared/schema.ts` contains all database models
- **AI Integration**: Google Gemini via Replit AI Integrations for itinerary generation and chat features
- **API Pattern**: RESTful endpoints under `/api/` prefix with pagination support

### Scalability Architecture (Designed for 1M+ Users)

#### Performance Optimizations
- **Response Compression**: Gzip compression (level 6) for all responses >1KB
- **In-Memory Caching**: LRU cache for frequently accessed data (`server/cache.ts`)
  - Regions: 1 hour TTL
  - Discover feed: 3 minutes TTL
  - Listings: 5 minutes TTL
  - Weather: 10 minutes TTL
- **Database Indexes**: Optimized indexes on all frequently queried columns (`migrations/0001_add_indexes.sql`)
- **Pagination**: All list endpoints support `page` and `limit` query parameters (max 100 items)

#### Rate Limiting (`server/rate-limiter.ts`)
- **General API**: 100 requests/minute per IP
- **AI Endpoints**: 10 requests/minute per IP (protects expensive AI calls)
- **Weather API**: 30 requests/minute per IP

#### Monitoring
- **Health Endpoint**: `GET /api/health` returns server status, cache stats, and uptime
- **Cache Invalidation**: Automatic invalidation when content is created/updated

#### Future Scaling Recommendations
- Add Redis for distributed caching when scaling horizontally
- Implement database read replicas for read-heavy workloads
- Add CDN for static assets and image optimization
- Consider message queues for background processing (notifications, AI jobs)

### Security Architecture (`server/security.ts`)

#### Input Validation
- **express-validator**: All API endpoints validate request body, params, and query strings
- **Validation Rules**:
  - Username: 3-50 characters, alphanumeric and underscores only
  - Password: 8+ characters, requires uppercase, lowercase, and number
  - Email: Valid email format
  - Title/description: Length limits (200/5000 chars) with XSS sanitization
  - Region IDs: Must be valid integers

#### Password Security
- **bcrypt**: 12 salt rounds for password hashing
- **Migration-safe**: Supports both legacy plain text and new hashed passwords during transition

#### Security Headers (helmet middleware)
- **CSP**: Restricts script/style sources, allows DreemVR iframes
- **HSTS**: 1-year max-age with includeSubDomains
- **X-Frame-Options**: SAMEORIGIN
- **X-Content-Type-Options**: nosniff
- **X-XSS-Protection**: Enabled in block mode
- **Permissions-Policy**: Restricts camera/microphone access

#### Request Protection
- **Body Size Limits**: 10KB JSON, 50KB for URL-encoded data
- **Rate Limiting**: Already documented in Scalability section
- **ETag Support**: Automatic response caching with weak ETags

### User Roles & Permissions (`shared/permissions.ts`)

| Role | Description | Key Capabilities |
|------|-------------|------------------|
| **Guest** | Browse without account | View listings, events, virtual tours |
| **Individual** | Personal traveler account | All guest + follow, RSVP, save itineraries, use AI planner |
| **Business** | Content creator account | All individual + create/edit/delete own listings & events, view analytics |
| **Admin** | Platform administrator | All business + verify listings, feature content, manage users, moderate |

**Permission Checking** (in AuthContext):
- `can(permission)` - Check single permission
- `canAny(permissions)` - Check if user has any of the permissions
- `canCreate()` - Check if user can create listings/events
- `roleDescription` - Human-readable description of current role

### Data Models
- **Users**: Authentication with guest/individual/business/admin account types
  - Business accounts have `registeredRegionId` - locked to one region for content creation
- **Regions**: Geographic areas (Nigerian states) with `isDisabled` flag for admin control
- **Listings**: Tourism spots, businesses with optional virtual tour integration
- **Events**: Time-based events with RSVP functionality
- **Itineraries**: AI-generated travel plans
- **Follows/RSVPs**: User relationship tables

### Business Features
- **Content Management**: Business accounts can create and edit their own listings and events
  - Create screens: `CreateListingScreen.tsx`, `CreateEventScreen.tsx`
  - Edit mode: Pass `listingId` or `eventId` route params to enable edit mode
  - API endpoints: `PUT /api/listings/:id`, `PUT /api/events/:id` (owner only)
- **Business Analytics** (`BusinessAnalyticsScreen.tsx`): View performance metrics for owned content
  - Overview tab: Total views, followers, RSVPs, verification status
  - Listings tab: Individual listing stats with edit button
  - Events tab: Individual event stats with RSVP export and edit button
  - Access via Profile > Business Analytics

### Admin Features
- **Region Management** (`AdminRegionsScreen.tsx`): Admins can add, edit, disable, or delete regions
  - Admin API endpoints: `GET/PUT/PATCH/DELETE /api/admin/regions/:id`
  - Disabled regions are hidden from regular users
  - Regions with listings/events cannot be deleted (foreign key constraint)
  - Access via Profile > Admin Tools > Manage Regions
- **User Management** (`AdminUsersScreen.tsx`): Search and manage user accounts
- **Content Management** (`AdminContentScreen.tsx`): Review, verify, and feature listings/events

### Key Design Patterns
- Shared types between client and server via `shared/` directory
- API requests centralized through `client/lib/query-client.ts`
- Storage interface pattern in `server/storage.ts` for database operations
- Component-based UI with themed variants (ThemedText, ThemedView)

## External Dependencies

### Database
- PostgreSQL database accessed via `DATABASE_URL` environment variable
- Drizzle ORM for type-safe database queries
- Drizzle Kit for migrations (`migrations/` directory)

### AI Services
- Replit AI Integrations providing Gemini API access
- Environment variables: `AI_INTEGRATIONS_GEMINI_API_KEY`, `AI_INTEGRATIONS_GEMINI_BASE_URL`
- Used for itinerary generation and conversational features
- Supports batch processing with rate limit handling

### Storage & Authentication
- AsyncStorage for client-side persistence (user sessions, region preferences)
- Server-side session management for authenticated API calls

### DreemVR Integration (`client/lib/dreemvr.ts`)
- Virtual tours powered by DreemVR embedded viewer
- URL Pattern: `https://create.dreemvr.com/viewer/index.php?code={CODE}`
- Store tour code in `virtualTourId` field (32-character alphanumeric)
- Full-screen immersive experience via `VirtualTourScreen` with WebView
- VR badge automatically shown on listing cards with virtual tours
- Helper functions: `getDreemVRUrl()`, `extractDreemVRCode()`, `hasVirtualTour()`

### Image Upload with Cloudflare R2 (`server/r2.ts`, `server/upload-routes.ts`)
- **Storage**: Cloudflare R2 (S3-compatible) for media files
- **Compression**: Images automatically compressed to max 1920x1080 with 85% quality using Sharp
- **File Types**: JPEG, PNG, GIF, WebP supported (max 10MB)
- **API Endpoints**:
  - `GET /api/upload/status` - Check if R2 is configured
  - `POST /api/upload` - Single file upload with compression
  - `POST /api/upload/multiple` - Batch upload (up to 10 files)
  - `DELETE /api/upload/:id` - Delete uploaded file
- **Database**: Media records tracked in `media` table with key, URL, size, and entity associations
- **Frontend**: `ImageUploader` component with camera/gallery picker, used in Create Listing/Event screens

**Required Environment Variables:**
- `CLOUDFLARE_ACCOUNT_ID` - Cloudflare account identifier
- `CLOUDFLARE_R2_ACCESS_KEY_ID` - R2 API access key
- `CLOUDFLARE_R2_SECRET_ACCESS_KEY` - R2 API secret key
- `CLOUDFLARE_R2_BUCKET_NAME` - R2 bucket name (e.g., "quest-media")
- `CLOUDFLARE_R2_PUBLIC_URL` - Public URL for serving uploaded files

### Third-Party Expo Modules
- expo-image for optimized image loading
- expo-calendar for event integration
- expo-haptics for tactile feedback
- expo-linear-gradient for visual effects
- react-native-webview for DreemVR virtual tour embedding
- react-native-maps for listing location maps

### Progressive Web App (PWA)
Quest supports PWA installation for web users, enabling offline access and native-like experience.

**PWA Files:**
- `public/manifest.json` - PWA web app manifest with app metadata, icons, and theme colors
- `public/service-worker.js` - Service worker for offline caching (network-first for API, cache-first for images)
- `public/pwa-icons/` - Icon assets in multiple sizes (72x72 to 512x512)
- `client/lib/pwa.ts` - Service worker registration and install prompt utilities
- `client/components/PWAInstallPrompt.tsx` - UI component prompting users to install the app

**PWA Features:**
- Installable to home screen on mobile and desktop
- Offline caching for static assets and API responses
- Native-like standalone display mode
- Theme color (#1B7F79) and background color (#121212) matching app theme
- Apple touch icon support for iOS

**Caching Strategy:**
- Static assets: Cache-first (images, icons)
- API endpoints: Network-first with fallback to cache
- Dynamic content: Stale-while-revalidate

**Install Prompt:**
- Shows on Profile screen for web users
- Appears when browser detects installability
- Can be dismissed (shows "Later" option)