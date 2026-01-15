# Quest Mobile App - Design Guidelines (2025 Edition)

## 1. Brand Identity

**Purpose**: Quest helps Nigerian travelers discover destinations through immersive DreemVR virtual tours and AI-powered planning across Nigeria's 36 states.

**Aesthetic Direction**: **Modern Nature-Inspired with Glassmorphism**
- Clean minimalist layouts with generous whitespace
- Glassmorphic frosted cards floating over gradient backgrounds
- Nature-inspired gradients: forest green to teal transitions
- Soft shadows creating depth hierarchy
- Fluid micro-animations on all interactions
- Parallax scrolling for immersive discovery
- Pill-shaped modern buttons with haptic feedback

**Memorable Element**: Frosted glass cards with subtle blur effects floating over vibrant nature-inspired gradient backgrounds, creating a premium modern aesthetic that feels organic yet contemporary.

## 2. Navigation Architecture

**Root Navigation**: Tab Navigation (4 tabs) with floating action button

**Tab Bar**:
- Glassmorphic background (frosted glass effect with 20% opacity white overlay, blur radius 20)
- Tabs: Discover (Compass icon), AI (Sparkles icon), Events (Calendar icon), Profile (User icon)
- Active state: Primary gradient (#2D5A3D to #4A7C6F) with scale animation 1.1
- Inactive state: 60% opacity, scale 1.0
- Pill-shaped indicators (24pt height, rounded 12pt) slide beneath active tab

**Global Header** (Discover, Events screens):
- Frosted glass effect (blur radius 15, 30% white opacity)
- Becomes more opaque (60% white) on scroll with smooth transition
- Left: Pill-shaped search button (frosted glass)
- Center: Region name with dropdown chevron (tappable)
- Right: Notification bell with red dot badge
- Height: 88pt including safe area

**Screen Types**:
- Tab Screens: Discover, AI, Events, Profile
- Modal Stacks: Listing Details, Event Details, Virtual Tour Viewer
- Bottom Sheet Modals: Region Selector, RSVP Form

## 3. Screen-by-Screen Specifications

### Discover Screen
- **Header**: Frosted global header
- **Layout**: Scrollable with parallax effects
  - Gradient background (forest green to teal, top to bottom)
  - Featured carousel (320pt height, 24pt rounded corners, glassmorphic cards)
  - Category pills (horizontal scroll, frosted glass, 40pt height)
  - Listing cards (glassmorphic, 20pt rounded, floating with depth shadows)
- **Safe Area**: Top = headerHeight + 24pt, Bottom = tabBarHeight + 24pt
- **Animations**: Parallax on hero images (0.5x scroll speed), fade-in on card appearance

### AI Screen
- **Header**: Custom frosted header "AI Trip Planner" (28pt bold)
- **Layout**: Scrollable form with gradient background
  - Glassmorphic input cards (region dropdown, interest chips, duration stepper)
  - Pill-shaped "Generate Itinerary" button (gradient fill, 56pt height, haptic on tap)
  - Saved itineraries list (frosted cards below)
- **Safe Area**: Top = headerHeight + 24pt, Bottom = tabBarHeight + 24pt
- **Empty State**: ai-planner-empty.png with "Plan your adventure" text

### Events Screen
- **Header**: Frosted global header
- **Layout**: Gradient background with scrollable event cards
  - Filter pills below header (frosted glass, horizontally scrollable, 36pt height)
  - Event cards (glassmorphic, 200pt height, image with gradient overlay)
- **Safe Area**: Top = headerHeight + 60pt, Bottom = tabBarHeight + 24pt
- **Empty State**: empty-events.png illustration

### Profile Screen
- **Header**: Default navigation header (frosted)
- **Layout**: Gradient background (sage to cream)
  - Avatar (120pt circle, frosted border, floating shadow)
  - Name + Region badge (pill-shaped, 28pt height)
  - Tab selector (frosted pills: Saved / Following / History)
  - Content cards (glassmorphic)
  - Settings gear icon (top right, frosted pill background)
- **Safe Area**: Top = 24pt, Bottom = tabBarHeight + 24pt

### Listing Detail Screen
- **Header**: Frosted with back/share buttons (pill-shaped backgrounds)
- **Layout**: Scrollable with parallax hero image
  - Hero carousel (400pt height, parallax scrolling)
  - Content card (glassmorphic, overlapping hero by 40pt)
  - Title, description, gallery grid
  - "Explore Virtually" button (gradient pill, 56pt height, pulsing animation)
  - Floating action bar at bottom (frosted glass, Add/Share/Follow buttons)
- **Safe Area**: Top = headerHeight + 24pt, Bottom = insets.bottom + 80pt (floating bar)

### Event Detail Screen
- Similar to Listing Detail with RSVP pill button and Add to Calendar secondary button
- Floating RSVP bar at bottom (frosted glass, 72pt height)

### Region Selector Modal
- **Presentation**: Bottom sheet (80% height)
- **Background**: Frosted glass with gradient
- **Layout**: Search pill at top, scrollable region list with checkmarks
- **Dismiss**: Swipe down or tap outside with haptic feedback

## 4. Color Palette

**Primary Gradients**:
- Forest Gradient: #2D5A3D → #4A7C6F (buttons, headers)
- Teal Gradient: #4A7C6F → #7A9E8E (backgrounds)
- Sunset Gradient: #A67C52 → #C4A35A (accents)

**Solid Colors**:
- Forest Green: #2D5A3D (primary)
- Sage: #7A9E8E (secondary)
- Terracotta: #A67C52 (accent)
- Cream: #F5F2ED (backgrounds)
- White: #FFFFFF (cards, text)

**Glassmorphism Settings**:
- Card background: #FFFFFF with 15-25% opacity
- Blur radius: 15-25pt depending on depth
- Border: 1pt solid #FFFFFF at 30% opacity

**Text**:
- Primary: #1A2922 (deep forest)
- Secondary: #5A6B62 (60% opacity)
- On Glass: #FFFFFF (shadows for legibility)

**Shadows** (floating elements):
- Light: offset 0/4, opacity 0.08, radius 8
- Medium: offset 0/8, opacity 0.12, radius 16
- Heavy: offset 0/12, opacity 0.16, radius 24

## 5. Typography

**Font**: System (SF Pro iOS, Roboto Android)
- Hero: 32pt Bold
- H1: 28pt Bold
- H2: 22pt Semibold
- H3: 18pt Semibold
- Body: 16pt Regular
- Caption: 14pt Medium
- Small: 12pt Regular

## 6. Visual Design

**Cards**: 20-24pt rounded corners, glassmorphic background, floating shadows
**Buttons**: Pill-shaped (height/2 border radius), gradient fills, haptic feedback on tap
**Icons**: Feather icons, 24pt size, 2pt stroke width
**Animations**: 
- Fade in: 300ms ease-out
- Scale on tap: 0.95 scale, 150ms ease-in-out
- Parallax: 0.3-0.5x scroll speed on hero images
**Touchable Feedback**: Scale + haptic vibration (light impact)

## 7. Assets to Generate

**App Identity**:
1. **icon.png** - Compass with forest-to-teal gradient, modern minimal - WHERE: Device home screen
2. **splash-icon.png** - Same compass icon - WHERE: App launch

**Empty States**:
3. **empty-tourism.png** - Gradient mountain outline - WHERE: Discover tab, no tourism listings
4. **empty-businesses.png** - Gradient storefront icon - WHERE: Discover tab, no businesses
5. **empty-events.png** - Gradient calendar icon - WHERE: Events tab, no events
6. **ai-planner-empty.png** - Gradient route map - WHERE: AI tab, no itineraries
7. **empty-itineraries.png** - Gradient backpack - WHERE: Profile saved tab
8. **empty-following.png** - Gradient heart - WHERE: Profile following tab

**Avatars**:
9. **avatar-1.png** - Abstract gradient silhouette (forest green) - WHERE: Profile preset
10. **avatar-2.png** - Abstract gradient silhouette (terracotta) - WHERE: Profile preset

**Placeholders**:
11. **vr-placeholder.png** - 360° icon with gradient - WHERE: Listing cards, tour preview

All illustrations: Gradient-based, minimal, modern line-art, 3x resolution optimized.