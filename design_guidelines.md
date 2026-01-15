# Quest Mobile App - Design Guidelines

## 1. Brand Identity

**Purpose**: Quest helps Nigerian travelers discover and explore destinations through immersive DreemVR virtual tours and AI-powered planning. It's a trusted discovery layer for tourism, local businesses, and events across Nigeria's 36 states.

**Aesthetic Direction**: **Nature-Inspired Organic Design**
- Earthy, organic color palette inspired by Nigerian landscapes
- Forest greens, terracotta browns, sage, and cream tones
- Leaf and nature motifs reflecting Nigeria's biodiversity
- Soft, rounded corners for a natural, approachable feel
- Photographic-forward with generous imagery
- Breathing whitespace for content to shine
- Subtle, natural interactions (no harsh animations)

**Memorable Element**: Nature-inspired cards with organic earth tones, rounded corners, and elegant gradient overlays that evoke the natural beauty of Nigerian landscapes.

## 2. Navigation Architecture

**Root Navigation**: Tab Navigation (4 tabs)

**Tab Bar**:
- Home: Discover
- Stars: AI
- Calendar: Events  
- User: Profile
- Tab bar background: Surface color with subtle top border
- Active state: Primary color with icon + label
- Inactive state: Text.secondary with icon only

**Global Header** (present on Discover, Events):
- Transparent by default, becomes solid white on scroll
- Left: Search icon button
- Center: Current region name (tappable → region selector modal)
- Right: Notification bell icon button

**Screen Stack Structure**:
- Discover Tab → Listing Details → Virtual Tour Viewer
- AI Tab → Itinerary Details → Listing Details
- Events Tab → Event Details → Virtual Tour Viewer
- Profile Tab → Saved Itineraries → Settings → Create Listing (Business)

## 3. Screen-by-Screen Specifications

### Discover Screen (Tab 1)
- **Header**: Transparent global header (search, region, notifications)
- **Layout**: Scrollable vertical feed
  - Featured Slider (full-width, 280pt height, rounded corners 16pt, auto-swipe)
  - Category Grid (3 columns: Tourism, Business, Events with icons + labels)
  - Section Headers: "Trending", "Upcoming Events", "Recently Added"
  - Listing Cards (horizontal scrollable lists per section)
- **Safe Area**: Top inset = headerHeight + 16pt, Bottom inset = tabBarHeight + 16pt
- **Components**: Hero slider with page indicators, category cards with icons, horizontal listing carousels

### AI Screen (Tab 2)
- **Header**: Custom header "AI Trip Planner" (bold, large title)
- **Layout**: Scrollable form with submit at bottom
  - Input fields: Region (dropdown), Interests (multi-select chips), Duration (stepper)
  - Primary CTA button: "Generate Itinerary"
  - Below form: List of saved itineraries (if any)
- **Safe Area**: Top = headerHeight + 16pt, Bottom = tabBarHeight + 16pt
- **Empty State**: Illustration (ai-planner-empty.png) with "Plan your perfect trip"

### Events Screen (Tab 3)
- **Header**: Transparent global header with date filter chips below
- **Layout**: Scrollable list of event cards
  - Filter chips: Today, This Week, This Month (horizontally scrollable)
  - Event cards: Image, title, date/time, location, RSVP count
- **Safe Area**: Top = headerHeight + 72pt (includes filter bar), Bottom = tabBarHeight + 16pt
- **Empty State**: Illustration (empty-events.png) "No events in this region"

### Profile Screen (Tab 4)
- **Header**: Default navigation header (no global header)
- **Layout**: Scrollable sections
  - Top: Avatar + Name + Region badge
  - Tabs: Saved Itineraries / Followed Businesses / RSVP History
  - Settings gear icon (top right) → Settings modal
  - Business accounts: "+ Create Listing" button below profile
- **Safe Area**: Top = 16pt, Bottom = tabBarHeight + 16pt

### Listing Detail Screen (Modal Stack)
- **Header**: Transparent with back button (left), share button (right)
- **Layout**: Scrollable
  - Hero image carousel (full-width, 320pt height)
  - Title + category badge + verified badge (if business)
  - Description text
  - "Explore Virtually" CTA (launches virtual tour in fullscreen WebView)
  - Image/video gallery grid
  - Location map snippet
  - Action buttons: Add to Itinerary, Share, Follow (businesses only)
- **Safe Area**: Top = headerHeight + 16pt, Bottom = insets.bottom + 16pt

### Event Detail Screen (Modal Stack)
- **Header**: Similar to listing detail
- **Layout**: Scrollable
  - Event image
  - Title, date/time, location
  - Organizer info
  - RSVP button (Email input modal) + Add to Calendar button
  - Virtual tour embed
  - Description
- **Safe Area**: Top = headerHeight + 16pt, Bottom = insets.bottom + 16pt

### Region Selector (Native Modal)
- **Presentation**: Bottom sheet modal (75% screen height)
- **Layout**: Searchable list of regions with checkmarks
- **Action**: Selecting region updates global state, closes modal

## 4. Color Palette

**Nature-Inspired Theme - Organic Earth Tones**

**Primary Colors**:  
- Forest Green: #2D5A3D (Primary - deep, trustworthy, nature-forward)
- Sage Green: #7A9E8E (Secondary - soft, calming accents)
- Primary Light: #4A7C6F (Cards, highlights)

**Accent Colors**:  
- Terracotta: #A67C52 (Warm accent for businesses, CTAs)
- Wheat Gold: #C4A35A (Highlights, badges, warnings)
- Earth Brown: #8B6F47 (Secondary accent)

**Background**:  
- Root: #F5F2ED (Warm cream)
- Default: #FFFFFF (Cards, modals)
- Secondary: #EBE8E3 (Muted cream)
- Tertiary: #E0DDD8 (Darker cream)

**Text**:  
- Primary: #2D3E36 (Deep forest)
- Secondary: #5A6B62 (Muted green-gray)
- Disabled: #8A9A90

**Semantic**:  
- Success: #4A7C59 (Natural green)
- Warning: #C4A35A (Wheat gold)
- Error: #B85C4D (Muted terracotta)

**Category Colors**:
- Tourism: Forest Green (#2D5A3D)
- Businesses: Terracotta (#A67C52)
- Events: Sage Green (#7A9E8E)

**Gradient Overlay** (for hero images): Linear gradient from rgba(0,0,0,0) to rgba(0,0,0,0.5)

## 5. Typography

**Font Family**: System font stack (SF Pro for iOS, Roboto for Android)

**Type Scale**:
- Hero Title: 32pt, Bold (Featured listings)
- H1: 28pt, Bold (Screen titles)
- H2: 22pt, Semibold (Section headers)
- H3: 18pt, Semibold (Card titles)
- Body: 16pt, Regular (Descriptions)
- Caption: 14pt, Regular (Metadata, labels)
- Small: 12pt, Regular (Badges, footnotes)

## 6. Visual Design

- **Cards**: 16pt border radius, subtle shadow (offset 0/2, opacity 0.08, radius 4)
- **Touchable Feedback**: Scale down to 0.97 on press, no harsh shadows
- **Icons**: Feather icons from @expo/vector-icons, 24pt default size
- **Buttons**: Primary = filled (Primary color), Secondary = outlined (Primary border), Text only for tertiary
- **Floating Action Button** (Business create): 56pt circle, Accent color, bottom-right, shadow (offset 0/4, opacity 0.12, radius 6)

## 7. Assets to Generate

**App Identity**:
1. **icon.png** - Compass with teal gradient, minimal design - Used: Device home screen
2. **splash-icon.png** - Same compass icon - Used: App launch screen

**Empty States**:
3. **empty-tourism.png** - Mountain landscape outline with binoculars - Used: Discover tab when no tourism listings
4. **empty-businesses.png** - Storefront illustration - Used: Discover tab when no businesses
5. **empty-events.png** - Calendar with pin markers - Used: Events tab when no events in region
6. **ai-planner-empty.png** - Map with dotted route line - Used: AI tab before generating itinerary
7. **empty-itineraries.png** - Backpack and travel journal - Used: Profile saved itineraries tab
8. **empty-following.png** - Heart with storefront - Used: Profile followed businesses tab

**User Avatars** (Preset options for profile):
9. **avatar-explorer.png** - Abstract explorer silhouette with teal accent
10. **avatar-traveler.png** - Abstract traveler silhouette with coral accent

**Virtual Tour Placeholder**:
11. **vr-placeholder.png** - 360° icon with "Tap to explore virtually" - Used: Listing cards before tour loads

All illustrations: Minimal line-art style, teal + coral accent colors, generous whitespace, optimized for mobile (2x/3x density).