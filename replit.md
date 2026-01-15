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
- **Framework**: Express.js server
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Location**: `shared/schema.ts` contains all database models
- **AI Integration**: Google Gemini via Replit AI Integrations for itinerary generation and chat features
- **API Pattern**: RESTful endpoints under `/api/` prefix

### Data Models
- **Users**: Authentication with guest/individual/business account types
- **Regions**: Geographic areas for content organization
- **Listings**: Tourism spots, businesses with optional virtual tour integration
- **Events**: Time-based events with RSVP functionality
- **Itineraries**: AI-generated travel plans
- **Follows/RSVPs**: User relationship tables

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

### Third-Party Expo Modules
- expo-image for optimized image loading
- expo-calendar for event integration
- expo-haptics for tactile feedback
- expo-web-browser for virtual tour viewing
- expo-linear-gradient for visual effects