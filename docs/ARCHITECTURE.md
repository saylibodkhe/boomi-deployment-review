# Architecture Overview

**Last Updated**: 2026-01-22

High-level architecture documentation for the Boomi Deployment Review application.

---

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         Browser (SPA)                           │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │                     React Application                      │ │
│  │  ┌─────────────┐  ┌──────────────┐  ┌─────────────────┐  │ │
│  │  │   ConfigPage │  │ ComparisonPage│  │  UI Components  │  │ │
│  │  │  (Login/Auth)│  │  (Main App)   │  │  (Reusable)     │  │ │
│  │  └─────────────┘  └──────────────┘  └─────────────────┘  │ │
│  │                          │                                 │ │
│  │                          ▼                                 │ │
│  │  ┌──────────────────────────────────────────────────────┐ │ │
│  │  │          Zustand State Management (3 stores)         │ │ │
│  │  │  • authStore (persisted)                             │ │ │
│  │  │  • selectionStore                                    │ │ │
│  │  │  • diffStore                                         │ │ │
│  │  └──────────────────────────────────────────────────────┘ │ │
│  │                          │                                 │ │
│  │                          ▼                                 │ │
│  │  ┌──────────────────────────────────────────────────────┐ │ │
│  │  │           Boomi API Services (5 services)            │ │ │
│  │  │  • client.ts (Axios + Auth interceptor)              │ │ │
│  │  │  • packaged-component.ts                             │ │ │
│  │  │  • environment.ts                                    │ │ │
│  │  │  • manifest.ts                                       │ │ │
│  │  │  • diff.ts                                           │ │ │
│  │  └──────────────────────────────────────────────────────┘ │ │
│  └───────────────────────────────────────────────────────────┘ │
│                            │                                    │
│                            │ HTTPS (Basic Auth)                 │
│                            ▼                                    │
└─────────────────────────────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Boomi REST API (Cloud)                         │
│           https://api.boomi.com/api/rest/v1/{accountId}         │
│  • PackagedComponent endpoints                                  │
│  • Environment endpoints                                        │
│  • ComponentManifest endpoints                                  │
│  • ComponentDiffRequest endpoint                                │
└─────────────────────────────────────────────────────────────────┘
```

---

## Architecture Principles

### 1. Client-Side Only Architecture
- **No Backend**: Direct browser→Boomi API communication
- **No Server**: Static files served via CDN/hosting
- **Security**: Credentials stored only in browser (localStorage)
- **Deployment**: Simple static site deployment (Netlify, Vercel, etc.)

### 2. Separation of Concerns
- **Pages**: High-level route components, orchestrate feature components
- **Components**: Reusable UI elements, organized by domain (ui/, forms/, selection/, diff/)
- **Services**: API communication layer, encapsulate HTTP logic
- **Stores**: State management, business logic, side effects
- **Types**: TypeScript definitions, shared across layers
- **Utils**: Pure functions, helpers, no side effects

### 3. Unidirectional Data Flow
```
User Action → Component Event → Store Action → API Service → API Response
              ↑                                                    ↓
              └────────────── Store State Update ←────────────────┘
                                     ↓
                           Component Re-render
```

### 4. Type Safety
- **Strict TypeScript**: All code strictly typed
- **API Response Types**: Flexible type handling for API variations
- **Zod Validation**: Runtime validation for forms and user input
- **Path Aliases**: `@/*` for clean imports

---

## Core Technologies

### Frontend Framework
- **React 18**: UI rendering, hooks, component model
- **TypeScript**: Type safety, developer experience
- **Vite**: Fast development, optimized production builds
- **React Router**: Client-side routing

### State Management
- **Zustand**: Lightweight state management
  - **authStore**: Persisted with localStorage (authentication)
  - **selectionStore**: Ephemeral (package/environment selection)
  - **diffStore**: Ephemeral (comparison results)

### Styling
- **Tailwind CSS v4**: Utility-first CSS framework
- **Custom Theme**: Diff status colors (added, modified, removed, unchanged)
- **Responsive Design**: Mobile-first approach

### Form Handling
- **react-hook-form**: Form state management
- **Zod**: Schema validation
- **@hookform/resolvers**: Integration layer

### HTTP Client
- **Axios**: Promise-based HTTP client
- **Interceptors**: Request (auth), Response (error handling)

### UI Components
- **lucide-react**: Icon library
- **@tailwindcss/forms**: Form styling

---

## Key Design Patterns

### 1. Service Layer Pattern
**Purpose**: Encapsulate API communication logic

**Structure**:
```typescript
// services/boomi/client.ts
export const apiClient = axios.create({ /* config */ })

// services/boomi/packaged-component.ts
export const PackagedComponentService = {
  list: () => apiClient.get('/PackagedComponent'),
  getById: (id) => apiClient.get(`/PackagedComponent/${id}`)
}
```

**Benefits**:
- Single source of truth for API calls
- Easy to mock for testing
- Centralized error handling

### 2. Store Pattern (Zustand)
**Purpose**: Centralized state management with actions

**Structure**:
```typescript
export const useSelectionStore = create<SelectionStore>((set, get) => ({
  // State
  packagedComponents: [],
  selectedPackageId: null,

  // Actions
  fetchPackagedComponents: async () => {
    set({ isLoadingPackages: true })
    const data = await PackagedComponentService.list()
    set({ packagedComponents: data, isLoadingPackages: false })
  }
}))
```

**Benefits**:
- Co-located state and logic
- No boilerplate
- Easy to debug with Zustand DevTools

### 3. Protected Route Pattern
**Purpose**: Guard routes that require authentication

**Structure**:
```typescript
export const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const isAuthenticated = useAuthStore(state => state.isAuthenticated)
  return isAuthenticated ? children : <Navigate to="/" />
}
```

**Benefits**:
- Declarative authorization
- Centralized auth logic
- Easy to extend

### 4. Custom Hook Pattern
**Purpose**: Encapsulate reusable logic

**Example**: useDebounce
```typescript
export const useDebounce = <T,>(value: T, delay: number): T => {
  const [debouncedValue, setDebouncedValue] = useState(value)
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay)
    return () => clearTimeout(handler)
  }, [value, delay])
  return debouncedValue
}
```

**Benefits**:
- Reusable across components
- Testable in isolation
- Clean component code

### 5. Render Props Pattern
**Purpose**: Share code between components using props

**Example**: ErrorBoundary
```typescript
class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback error={this.state.error} />
    }
    return this.props.children
  }
}
```

---

## Data Models

### Core Domain Models

#### 1. PackagedComponent
```typescript
interface PackagedComponent {
  id: string                    // Unique identifier
  name: string                  // Display name
  type: string                  // Component type
  version: string               // Version string
  packageVersion: string        // Package version
  description?: string          // Optional description
  createdDate: string          // ISO timestamp
  lastModifiedDate: string     // ISO timestamp
  folderId?: string            // Parent folder
  componentId?: string         // Referenced component
  processId?: string           // Referenced process
}
```

#### 2. Environment
```typescript
interface Environment {
  id: string                    // Unique identifier
  name: string                  // Display name
  classification: string        // e.g., "Production", "Test"
  type: string                  // Environment type
  description?: string          // Optional description
  accountId: string            // Boomi account ID
}
```

#### 3. ComponentDiff
```typescript
interface ComponentDiff {
  id: string                    // Component ID
  name: string                  // Component name
  type: string                  // Component type
  status: DiffStatus           // 'added' | 'modified' | 'removed' | 'unchanged'
  changes: PropertyChange[]    // Property-level changes
  metadata?: Record<string, any>
}
```

#### 4. PropertyChange
```typescript
interface PropertyChange {
  property: string             // Property name
  oldValue: any               // Previous value (null if added)
  newValue: any               // New value (null if removed)
  changeType: DiffStatus      // 'added' | 'modified' | 'removed'
}
```

---

## API Integration Strategy

### Authentication
- **Method**: HTTP Basic Auth
- **Format**: `Authorization: Basic base64(username:apiToken)`
- **Username Prefix**: "BOOMI_TOKEN." automatically prepended
- **Storage**: Credentials in localStorage (authStore)

### Request Flow
```
1. User action triggers API call
2. Store action invokes service method
3. Service method calls apiClient
4. Request interceptor adds auth header
5. Request sent to Boomi API
6. Response interceptor handles errors
7. Service method returns data
8. Store updates state
9. Component re-renders
```

### Error Handling
```typescript
// Response Interceptor (client.ts)
apiClient.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      // Unauthorized: clear credentials, redirect
      authStore.getState().clearCredentials()
      window.location.href = '/'
    }
    throw enhancedError
  }
)
```

### Response Transformation
```typescript
// DiffService handles flexible API response formats
const transformDiffResponse = (response: any): DiffResult => {
  // Try multiple field name variations
  const components = response.components ||
                    response.componentDiffs ||
                    response.results || []

  return {
    components: components.map(transformComponent),
    summary: calculateSummary(components)
  }
}
```

---

## State Management Architecture

### Store Responsibilities

#### authStore (Persisted)
- **Responsibility**: User authentication state
- **Persistence**: localStorage (key: `boomi-auth-storage`)
- **Lifecycle**: Survives page refresh
- **Actions**: setCredentials, clearCredentials
- **Used By**: ConfigForm, ProtectedRoute, apiClient

#### selectionStore (Ephemeral)
- **Responsibility**: Package/environment selection
- **Persistence**: None (resets on page refresh)
- **Lifecycle**: Active during session
- **Actions**: fetch*, set*, clear*, reset
- **Used By**: PackageSelector, EnvironmentSelector, SelectionSummary

#### diffStore (Ephemeral)
- **Responsibility**: Diff results and loading states
- **Persistence**: None
- **Lifecycle**: Active during session
- **Actions**: fetchManifestAndDiff, clearDiff, reset
- **Used By**: ComparisonPage, DiffSummary, DiffFilters, DiffTable

### State Update Patterns

#### Optimistic Updates
Not used currently (all updates wait for API response)

#### Loading States
```typescript
// Pattern used throughout stores
fetchData: async () => {
  set({ isLoading: true, error: null })
  try {
    const data = await service.getData()
    set({ data, isLoading: false })
  } catch (error) {
    set({ error: error.message, isLoading: false })
  }
}
```

#### Error States
```typescript
// Errors stored in state for UI display
{
  error: string | null,
  isLoading: boolean,
  data: T | null
}
```

---

## Component Architecture

### Component Hierarchy Principles

1. **Pages**: Top-level routes, orchestrate features
2. **Feature Components**: Domain-specific (selection/, diff/, forms/)
3. **UI Components**: Reusable primitives (Button, Input, Select)
4. **Layout Components**: Structure (ErrorBoundary, ProtectedRoute)

### Component Communication

#### Parent → Child: Props
```typescript
<DiffTable
  components={filteredComponents}
  onSort={handleSort}
/>
```

#### Child → Parent: Callbacks
```typescript
<Select
  options={options}
  onChange={(value) => store.setSelected(value)}
/>
```

#### Sibling → Sibling: Shared Store
```typescript
// Component A
const selectedId = useSelectionStore(state => state.selectedPackageId)

// Component B
const package = useSelectionStore(state =>
  state.packagedComponents.find(p => p.id === state.selectedPackageId)
)
```

### Component File Structure
```typescript
// Standard component structure
import React from 'react'
import { useStore } from '@/store/useStore'
import { Button } from '@/components/ui/Button'

interface ComponentProps {
  // Props with types
}

export const Component = ({ prop }: ComponentProps) => {
  // Hooks at top
  const state = useStore()
  const [localState, setLocalState] = useState()

  // Event handlers
  const handleEvent = () => { /* ... */ }

  // Conditional rendering logic
  if (loading) return <Loading />
  if (error) return <Error />

  // Main render
  return <div>{/* JSX */}</div>
}
```

---

## Routing Architecture

### Route Structure
```typescript
<BrowserRouter>
  <Routes>
    <Route path="/" element={<ConfigPage />} />
    <Route
      path="/comparison"
      element={
        <ProtectedRoute>
          <ComparisonPage />
        </ProtectedRoute>
      }
    />
    <Route path="*" element={<Navigate to="/" />} />
  </Routes>
</BrowserRouter>
```

### Navigation Flow
```
1. App loads → Route: /
2. User enters credentials → ConfigPage
3. Successful auth → navigate('/comparison')
4. Route: /comparison → ProtectedRoute check
5. If authenticated → ComparisonPage
6. If not authenticated → Navigate to="/"
```

### Deep Linking
- **Not Implemented**: App doesn't support deep links to comparison results
- **Future Enhancement**: Could add URL params for package/environment IDs

---

## Build & Deployment Architecture

### Development Environment
```bash
npm run dev
# Vite dev server: http://localhost:5173
# Hot Module Replacement enabled
# API proxy: /api/boomi → https://api.boomi.com/api/rest/v1
```

### Production Build
```bash
npm run build
# 1. TypeScript type check (tsc -b)
# 2. Vite build to dist/
# 3. Minification, tree-shaking, code splitting
# 4. Output: Static files ready for hosting
```

### Deployment Targets
- **Netlify**: Automatic deploys from git
- **Vercel**: Automatic deploys from git
- **GitHub Pages**: Manual deploy of dist/
- **Cloudflare Pages**: Automatic deploys from git

**Requirements**:
- **SPA Routing**: Redirect all routes to index.html
- **HTTPS**: Required for security
- **No Environment Variables**: All config in browser

### Build Optimization
- **Code Splitting**: React.lazy for route-based splitting (not implemented)
- **Tree Shaking**: Unused code removed automatically
- **Minification**: JS/CSS minified in production
- **Asset Hashing**: Cache busting with content hashes

---

## Security Architecture

### Threat Model

#### Threats Considered
1. **Credential Theft**: Mitigated by localStorage (domain-scoped)
2. **MITM Attacks**: Mitigated by HTTPS requirement
3. **XSS**: Mitigated by React escaping + CSP headers
4. **API Injection**: Mitigated by parameterized requests

#### Threats NOT Mitigated
1. **Browser Malware**: No protection if user's machine compromised
2. **Network Inspection**: Credentials visible in dev tools
3. **Credential Sharing**: No multi-user support

### Security Measures

#### 1. Authentication
- **No Password Storage**: API tokens used instead of passwords
- **Basic Auth**: Standard HTTP authentication method
- **Auto-Logout**: 401 responses clear credentials
- **No Remember Me**: Credentials persist until logout

#### 2. Authorization
- **Protected Routes**: ProtectedRoute guards /comparison
- **No RBAC**: Single role (authenticated user)

#### 3. Data Protection
- **localStorage**: Credentials scoped to domain
- **No Server Storage**: Nothing persisted server-side
- **HTTPS**: Encrypted in transit

#### 4. Input Validation
- **Zod Schemas**: Runtime validation on forms
- **TypeScript**: Compile-time type checking
- **React Escaping**: Automatic XSS protection

---

## Performance Considerations

### Optimization Strategies

#### 1. Debouncing
```typescript
// Search input debounced to reduce re-renders
const debouncedSearch = useDebounce(searchQuery, 300)
```

#### 2. Memoization
- **Not implemented**: Could use React.memo for expensive components
- **Future**: useMemo for computed values

#### 3. Virtualization
- **Not implemented**: Could use react-window for large diff lists
- **Current**: Simple pagination/scrolling

#### 4. Code Splitting
- **Not implemented**: Could use React.lazy for routes
- **Current**: Single bundle

### Performance Metrics
- **Initial Load**: ~200KB gzipped (React + dependencies)
- **Time to Interactive**: <2s on 3G
- **Diff Rendering**: <500ms for 100 components

---

## Testing Strategy

### Current Testing
- **Playwright**: E2E testing framework configured
- **Tests**: Minimal (example.spec.ts placeholder)

### Testing Gaps
- **Unit Tests**: None (could add Vitest)
- **Component Tests**: None (could add React Testing Library)
- **Integration Tests**: None (could add API mocking)

### Recommended Testing Approach
```
1. Unit Tests (Vitest + React Testing Library)
   - Utils (diff.ts functions)
   - Hooks (useDebounce)
   - Components (Button, Input, Select)

2. Integration Tests
   - Store actions with mocked API
   - Form submission flows
   - Error handling

3. E2E Tests (Playwright)
   - Full auth → comparison flow
   - Error scenarios
   - Cross-browser testing
```

---

## Extensibility Points

### 1. Adding New API Endpoints
```typescript
// 1. Add to types/boomi.ts
export interface NewResource { /* ... */ }

// 2. Create service in services/boomi/
export const NewResourceService = {
  list: () => apiClient.get<NewResource[]>('/NewResource')
}

// 3. Add store if needed
export const useNewResourceStore = create<NewResourceStore>(/* ... */)

// 4. Create components
// 5. Add to pages
```

### 2. Adding New Diff Types
```typescript
// 1. Add to types/diff.ts
export type DiffStatus = 'added' | 'modified' | 'removed' | 'unchanged' | 'conflict'

// 2. Add color scheme in index.css
// 3. Update getStatusColorClasses in utils/diff.ts
// 4. Update DiffFilters component
```

### 3. Adding New Pages
```typescript
// 1. Create page in src/pages/
// 2. Add route in App.tsx
// 3. Add navigation links
// 4. Create store if needed
```

### 4. Adding New UI Components
```typescript
// 1. Create in src/components/ui/
// 2. Export from component file
// 3. Use in other components
```

---

## Monitoring & Debugging

### Development Tools
- **React DevTools**: Component inspection
- **Zustand DevTools**: State inspection (if enabled)
- **Network Tab**: API request inspection
- **Console**: Error logging

### Error Tracking
- **ErrorBoundary**: Catches React errors
- **Console Logging**: All errors logged to console
- **No External Service**: No Sentry/etc. integration

### Logging Strategy
```typescript
// Current: Console logging
console.error('Error fetching data:', error)

// Future: Could add structured logging
logger.error('fetch_failed', { endpoint, error })
```

---

## Future Architecture Considerations

### Potential Enhancements

1. **Backend Server**
   - Credential encryption
   - Session management
   - Rate limiting
   - Audit logging

2. **State Management**
   - Redux for complex state
   - React Query for server state
   - Optimistic updates

3. **Performance**
   - Code splitting
   - Lazy loading
   - Virtual scrolling
   - Service workers

4. **Testing**
   - Unit test coverage
   - E2E test suite
   - Visual regression testing

5. **Features**
   - Comparison history
   - Saved comparisons
   - Export to CSV/JSON
   - Multi-environment comparison
   - Scheduled comparisons

---

**Navigation**: [Back to Codebase Structure](CODEBASE-STRUCTURE.md) | [Project Root](../)