# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Boomi Deployment Review is a React TypeScript web application that compares Boomi packaged components between versions and environments. It analyzes component differences, extensions/overrides, and code smells using XPath-based rules similar to SonarQube.

## Commands

### Development
```bash
npm run dev          # Start development server at http://localhost:5173
npm run build        # TypeScript compilation + Vite production build
npm run preview      # Preview production build locally
```

### Testing
```bash
npm test            # Run unit tests with Vitest (watch mode)
npm run test:ui     # Run unit tests with Vitest UI
npm run test:run    # Run unit tests once (CI mode)
npx playwright test # Run end-to-end tests with Playwright
```

Note: Vitest runs `**/*.test.ts` files (unit tests). Playwright runs `**/*.spec.ts` files (e2e tests).

### Code Quality
```bash
npm run lint        # ESLint on src/**/*.{ts,tsx}
npm run format      # Format code with Prettier
```

## Architecture

### State Management (Zustand)

All application state is managed through Zustand stores with localStorage persistence:

- **authStore.ts**: Boomi API credentials (username, apiToken, accountId, baseUrl)
- **selectionStore.ts**: User selections (packageId, environmentId, comparison mode)
- **diffStore.ts**: Component comparison results and diff calculations
- **extensionStore.ts**: Component extensions/overrides analysis results
- **codeSmellStore.ts**: Static analysis violations and severity scores
- **componentMetadataStore.ts**: Cached component metadata (names, types)

Each store provides actions to fetch, transform, and clear its data. The stores orchestrate calls to Boomi API service modules.

### Boomi API Services (src/services/boomi/)

All Boomi API interactions go through `client.ts`, which provides:
- HTTP Basic Auth with credentials from authStore
- Rate limiting (10 requests/second with automatic queueing)
- 503 retry logic with exponential backoff (3 retries)
- 401 auto-logout
- Vite dev proxy (`/api/boomi`) to avoid CORS in development

Key service modules:
- **packaged-component.ts**: Query packaged components by packageId
- **environment.ts**: List available environments
- **manifest.ts**: Fetch component manifests (list of componentId + version)
- **component-diff.ts**: Request detailed diffs between component versions
- **component.ts**: Fetch component XML and extract shape names
- **component-extensions.ts**: Parse component XML to extract extensions, connections, and process property overrides
- **component-metadata.ts**: Batch-fetch component metadata (names, types) with caching
- **deployed-package.ts**: Query deployed packages in environments
- **code-smell-analysis.ts**: Analyze component XML against XPath rules

### Component Comparison Flow

When comparing packages or versions:

1. **Fetch manifests**: Get component lists (ID + version) for source and target
2. **Identify differences**: Compare component IDs and versions to categorize as added/modified/removed/unchanged
3. **Fetch detailed diffs**: For modified components, call ComponentDiffService to get property-level changes
4. **Transform API responses**: Convert Boomi's GenericDiff format into UI-friendly PropertyChange objects
5. **Resolve shape names**: Fetch component XML to map shape IDs (e.g., "shape30") to human-readable names
6. **Store results**: Save to diffStore for rendering in DiffTable component

The diff transformation logic (in `diffStore.ts`) includes sophisticated XPath parsing to extract shape context and resolve shape references for better readability.

### Extensions & Overrides Analysis

The app analyzes three types of component overrides:

1. **Extensions (ObjectDefinitions)**: Custom connector extensions with profiles
2. **Connections (ConnectionOverride)**: Connection field override settings
3. **Process Properties (DefinedProcessPropertyOverrides)**: Process property override configurations

Key implementation details:
- **XML Parsing**: Uses `fast-xml-parser` to parse component XML from `/Component/{id}~{version}` endpoint
- **XPath Navigation**: Navigates to `bns:Component/bns:processOverrides/Overrides` section
- **Component Naming**: Fetches component metadata via `/ComponentMetadata` to display friendly names instead of IDs
- **Not Enabled Status**: Special handling for connections where all fields have `overrideable="false"`

The comparison logic (in `component-extensions.ts`) compares source and target overrides by ID, detecting additions, removals, modifications, and unchanged items.

### Code Smell Analysis

Static analysis system inspired by SonarQube:

1. **Rule definitions** in `sonarqube-rules.xml`: XPath patterns with severity levels
2. **Rule parser** (`sonarqube/rule-parser.ts`): Parses XML rules into JavaScript objects
3. **XPath evaluator** (`sonarqube/xpath-evaluator.ts`): Uses browser's native XPathEvaluator to run rules against component XML
4. **Severity scoring**: Violations are summed to calculate component severity (clean/low/medium/high/critical)
5. **Batch analysis** with concurrency control (5 components at a time) to avoid overwhelming the API

Analysis extracts component names and types directly from XML when metadata is unavailable.

### Path Aliases

The project uses `@/` as an alias for `src/`:
```typescript
import { useAuthStore } from '@/store/authStore'
import { DiffTable } from '@/components/diff/DiffTable'
```

This is configured in both `tsconfig.json` and `vite.config.ts`.

### Custom Diff for Maps

The application includes special handling for Boomi Map components to display property-level changes in a human-readable format. When showing diffs for Map components, the changes are displayed with improved formatting to distinguish between profile definitions, field mappings, and other map properties.

## Key Implementation Patterns

### Async Data Fetching

When fetching data from Boomi APIs:
1. Set loading state to true
2. Clear previous error state
3. Use try/catch with detailed console logging
4. Transform API responses into UI-friendly formats
5. Update store state with results or error messages
6. Always set loading state to false in finally block

### Batch API Calls

For operations requiring multiple API calls (e.g., fetching metadata for 50 components):
- Use `ComponentMetadataService.getBatch()` which implements request batching
- Returns a Map for efficient lookups
- Automatically handles rate limiting via the client interceptor

### Shape Name Resolution

Many Boomi diff responses reference shape IDs like "shape30". To improve UX:
1. Fetch component XML for both source and target versions
2. Parse XML to extract shape[@id] and shape[@name] attributes
3. Build Map<shapeId, shapeName> for both versions
4. During diff transformation, replace shape IDs with "ShapeName (shapeId)"

This happens in `diffStore.ts` transformComponentDiffResponse() function.

### Error Handling

- Network errors, 503s, and 401s are handled by client.ts interceptors
- Component-level errors during batch operations don't fail the entire operation
- Error components are included in results with status information
- All errors include detailed console logging for debugging

## Testing

- **Unit tests**: Use Vitest with `jsdom` environment for DOM testing
- **E2E tests**: Use Playwright with auto-starting dev server
- Test files use `.test.ts` suffix for unit tests, `.spec.ts` for e2e tests
- When writing tests, ensure API mocking accounts for rate limiting and retry logic

## Development Notes

- The Vite dev server proxies `/api/boomi/*` to `https://api.boomi.com/api/rest/v1` to avoid CORS
- In production, the app makes direct requests to the configured baseUrl
- Credentials are stored in browser localStorage (key: `boomi-auth-storage`)
- All console.log statements include service prefixes like `[ComponentExtensions]` or `[CodeSmellAnalysis]` for easier debugging
- The rate limiter in client.ts is critical - removing it may cause 429 errors from Boomi API
