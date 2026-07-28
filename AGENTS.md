# AI Agents Guide

## Welcome AI Agents! 🤖

Orbit is designed to be AI-agent friendly. This guide helps AI agents understand how to interact with the codebase.

## Codebase Structure

```
orbit/
├── src/
│   ├── app/          # Next.js app router
│   ├── components/    # React components
│   ├── lib/           # Core logic and utilities
│   ├── store/         # Zustand state management
│   └── types/         # TypeScript types
├── public/           # Static assets
├── tests/            # Test files
└── scripts/          # Build scripts
```

## Key Files for AI Agents

### 1. **Main Entry Point**
- `src/app/page.tsx` - Main application page
- `src/components/OrbitApp.tsx` - Root component

### 2. **State Management**
- `src/store/useOrbitStore.ts` - Zustand store
- Actions: `setSource()`, `addDestination()`, `toggleMode()`

### 3. **API Integrations**
- `src/app/api/` - API route handlers
- `src/lib/osrm.ts` - OSRM routing
- `src/lib/nominatim.ts` - Geocoding
- `src/lib/overpass.ts` - POI queries

### 4. **Type Definitions**
- `src/lib/types.ts` - All TypeScript types
- `POI_CATEGORIES` - Allowlisted POI types

## Common Tasks for AI Agents

### Adding a New POI Category

1. Add to `POI_CATEGORIES` in `src/lib/types.ts`
2. Add icon to `ICONS` in `src/components/PoiCategoryBar.tsx`
3. Add test in `src/lib/__tests__/overpass.test.ts`

### Adding a New Feature

1. Add state to `OrbitState` type
2. Add actions to `useOrbitStore`
3. Create components in `src/components/`
4. Add tests in `__tests__` directories

### Fixing a Bug

1. Identify the failing test
2. Locate the relevant component/store
3. Make minimal, focused changes
4. Update tests if behavior changes

## Testing Guidelines

```bash
# Run all tests
npm test

# Run specific test file
npm test src/lib/__tests__/overpass.test.ts

# Watch mode
npm run test:watch
```

## Build Process

```bash
# Development build
npm run dev

# Production build
npm run build

# Lint code
npm run lint
```

## AI Agent Best Practices

✅ **Do:**
- Follow existing code patterns
- Write TypeScript types for new features
- Add tests for new functionality
- Keep changes minimal and focused
- Use comments only to explain non-obvious decisions, constraints, invariants, or tradeoffs; do not narrate self-evident code
- Use descriptive commit messages

❌ **Don't:**
- Modify package.json versions
- Change build configurations
- Remove existing tests
- Add unnecessary dependencies
- Make broad architectural changes

## Understanding the Architecture

```mermaid
graph TD
    A[User] --> B[Next.js App]
    B --> C[Zustand Store]
    C --> D[MapLibre]
    C --> E[OSRM API]
    C --> F[Nominatim]
    C --> G[Overpass]
    D --> H[OpenStreetMap]
    E --> I[Routing Data]
    F --> J[Addresses]
    G --> K[POIs]
```

## API Documentation

### Internal APIs

- `GET /api/search?q={query}` - Address search
- `GET /api/reverse?lat={lat}&lng={lng}` - Reverse geocoding
- `GET /api/route?fromLat={lat}&fromLng={lng}&toLat={lat}&toLng={lng}&mode={mode}` - Routing
- `GET /api/pois?category={category}&bbox={south,west,north,east}` - POI lookup

### External Services

- **OSRM**: https://routing.openstreetmap.de/
- **Nominatim**: https://nominatim.openstreetmap.org/
- **Overpass**: https://overpass-api.de/

## Debugging Tips

1. **Check console logs** for API errors
2. **Inspect network requests** to see API responses
3. **Use React DevTools** to inspect state
4. **Check localStorage** for persisted data

##