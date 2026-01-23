# Codebase Structure Reference

**Last Updated**: 2026-01-22 (Updated Environment service to use POST query)

This document provides a comprehensive map of the entire codebase for quick navigation and reference.

---

## Project Overview

**Boomi Deployment Review** is a React TypeScript SPA that compares Boomi packaged components between environments with detailed property-level diff visualization.

**Tech Stack**: React 18, TypeScript, Vite, Tailwind CSS 4, Zustand, React Router, react-hook-form, Zod, Axios

---

## Directory Structure

```
c:\Code\VSCode\boomi-deployment-review/
├── docs/                           # Project documentation (THIS FOLDER)
│   ├── CODEBASE-STRUCTURE.md      # Detailed file/folder reference
│   └── ARCHITECTURE.md            # High-level architecture overview
├── src/                           # Main source code
│   ├── components/                # React components
│   │   ├── ui/                   # Base UI components (Button, Input, Select)
│   │   ├── forms/                # Form components (ConfigForm)
│   │   ├── selection/            # Selection components (Package, Environment)
│   │   ├── diff/                 # Diff display components (Table, Detail, etc)
│   │   ├── ErrorBoundary.tsx     # Error boundary wrapper
│   │   └── ProtectedRoute.tsx    # Authentication guard
│   ├── pages/                    # Page-level components
│   │   ├── ConfigPage.tsx        # Login/credential configuration
│   │   └── ComparisonPage.tsx    # Main comparison interface
│   ├── services/                 # External service integrations
│   │   └── boomi/               # Boomi API services
│   │       ├── client.ts         # Axios client with auth
│   │       ├── packaged-component.ts
│   │       ├── environment.ts
│   │       ├── manifest.ts
│   │       └── diff.ts
│   ├── store/                    # Zustand state management
│   │   ├── authStore.ts         # Authentication state (persisted)
│   │   ├── selectionStore.ts    # Package/environment selection
│   │   └── diffStore.ts         # Diff results state
│   ├── types/                    # TypeScript type definitions
│   │   ├── boomi.ts             # Boomi API types
│   │   └── diff.ts              # Diff-related types
│   ├── utils/                    # Utility functions
│   │   └── diff.ts              # Diff filtering, sorting, searching
│   ├── hooks/                    # Custom React hooks
│   │   └── useDebounce.ts       # Debounce hook
│   ├── App.tsx                   # Main router component
│   ├── main.tsx                  # React entry point
│   └── index.css                 # Global styles (Tailwind)
├── tests/                         # E2E tests (Playwright)
│   └── example.spec.ts
├── index.html                     # HTML entry point
├── package.json                   # Dependencies and scripts
├── tsconfig.json                  # TypeScript configuration
├── vite.config.ts                # Vite build configuration
├── playwright.config.ts          # E2E test configuration
└── .prettierrc                   # Code formatting rules
```

---

## Quick Reference: Key Files by Feature

### Authentication & Security
- **Login Page**: [src/pages/ConfigPage.tsx](../src/pages/ConfigPage.tsx)
- **Login Form**: [src/components/forms/ConfigForm.tsx](../src/components/forms/ConfigForm.tsx)
- **Auth Store**: [src/store/authStore.ts](../src/store/authStore.ts) (persisted to localStorage)
- **Protected Routes**: [src/components/ProtectedRoute.tsx](../src/components/ProtectedRoute.tsx)
- **API Client**: [src/services/boomi/client.ts](../src/services/boomi/client.ts) (Basic Auth interceptor)

### Main Comparison Flow
- **Main Page**: [src/pages/ComparisonPage.tsx](../src/pages/ComparisonPage.tsx)
- **Selection Store**: [src/store/selectionStore.ts](../src/store/selectionStore.ts)
- **Diff Store**: [src/store/diffStore.ts](../src/store/diffStore.ts)
- **Package Selector**: [src/components/selection/PackageSelector.tsx](../src/components/selection/PackageSelector.tsx)
- **Environment Selector**: [src/components/selection/EnvironmentSelector.tsx](../src/components/selection/EnvironmentSelector.tsx)
- **Selection Summary**: [src/components/selection/SelectionSummary.tsx](../src/components/selection/SelectionSummary.tsx)

### Diff Visualization
- **Summary Cards**: [src/components/diff/DiffSummary.tsx](../src/components/diff/DiffSummary.tsx)
- **Status Filters**: [src/components/diff/DiffFilters.tsx](../src/components/diff/DiffFilters.tsx)
- **Diff Table**: [src/components/diff/DiffTable.tsx](../src/components/diff/DiffTable.tsx) (search, sort, filter)
- **Diff Row**: [src/components/diff/DiffRow.tsx](../src/components/diff/DiffRow.tsx) (expandable)
- **Diff Detail**: [src/components/diff/DiffDetail.tsx](../src/components/diff/DiffDetail.tsx) (property changes)
- **Diff Utilities**: [src/utils/diff.ts](../src/utils/diff.ts) (categorize, filter, sort, search)

### Boomi API Services
- **Base Client**: [src/services/boomi/client.ts](../src/services/boomi/client.ts)
- **Packages**: [src/services/boomi/packaged-component.ts](../src/services/boomi/packaged-component.ts)
- **Environments**: [src/services/boomi/environment.ts](../src/services/boomi/environment.ts)
- **Manifests**: [src/services/boomi/manifest.ts](../src/services/boomi/manifest.ts)
- **Diffs**: [src/services/boomi/diff.ts](../src/services/boomi/diff.ts)

### UI Components
- **Button**: [src/components/ui/Button.tsx](../src/components/ui/Button.tsx)
- **Input**: [src/components/ui/Input.tsx](../src/components/ui/Input.tsx)
- **Select**: [src/components/ui/Select.tsx](../src/components/ui/Select.tsx) (searchable dropdown)

### Type Definitions
- **Boomi Types**: [src/types/boomi.ts](../src/types/boomi.ts)
- **Diff Types**: [src/types/diff.ts](../src/types/diff.ts)

---

## Component Hierarchy

```
App.tsx
├── ConfigPage (Route: /)
│   └── ConfigForm
│       ├── Input (username, apiToken, accountId)
│       └── Button (Test Connection, Submit)
│
└── ComparisonPage (Route: /comparison, Protected)
    ├── Header (Logout button)
    ├── PackageSelector
    │   └── Select (searchable)
    ├── EnvironmentSelector
    │   └── Select (searchable)
    ├── SelectionSummary
    │   └── Button (Compare, Clear)
    │
    └── Results Section (conditional)
        ├── DiffSummary
        │   └── Stat Cards (Total, Added, Modified, Removed, Unchanged)
        ├── DiffFilters
        │   └── Filter Buttons (All, Added, Modified, Removed, Unchanged)
        └── DiffTable
            ├── Search Input (debounced)
            ├── Sortable Headers (name, type, status)
            └── DiffRow[] (expandable)
                └── DiffDetail (property changes)
                    ├── Property name + change type badge
                    └── Old Value | Arrow | New Value (with copy buttons)
```

---

## Data Flow

### 1. Authentication Flow
```
ConfigPage → ConfigForm
  → User enters credentials
  → Form validation (Zod)
  → testConnection() in client.ts
    → GET /Account (verify credentials)
    → Success: setCredentials(authStore) → navigate to /comparison
    → Failure: clearCredentials(authStore) → show error
```

### 2. Package/Environment Loading
```
ComparisonPage (mount)
  → fetchPackagedComponents() (selectionStore)
    → PackagedComponentService.list()
    → Update selectionStore.packagedComponents
  → fetchEnvironments() (selectionStore)
    → EnvironmentService.list()
      → POST /Environment/query with QueryFilter
      → Returns: { "@type": "QueryResult", "result": [{ "id", "name", "classification" }] }
    → Update selectionStore.environments
  → EnvironmentSelector transforms to Select options:
    → value: env.id (UUID - used for API calls)
    → label: env.name (displayed in UI)
    → subtitle: env.classification
```

### 3. Comparison Flow
```
User selects package + environment
  → setSelectedEnvironment(env.id) stores UUID in selectedEnvironmentId
  → SelectionSummary "Compare" button
    → fetchManifestAndDiff(selectedPackageId, selectedEnvironmentId) (diffStore)
      Step 1: ManifestService.get(packageId)
        → GET /PackagedComponent/{id}/ComponentManifest
        → Returns component IDs in package
      Step 2: Extract component IDs from manifest
      Step 3: DiffService.request({ packageId, environmentId: selectedEnvironmentId, componentIds })
        → POST /ComponentDiffRequest with environment UUID
        → transformDiffResponse() (handles flexible API format)
        → Returns DiffResult with components + summary
      → Update diffStore.diffResult
  → ComparisonPage displays results
    → DiffSummary (statistics)
    → DiffFilters (status filtering)
    → DiffTable (search, sort, filter)
      → DiffRow (expandable)
        → DiffDetail (property-level changes)
```

### 4. Search & Filter Flow
```
DiffTable
  ├── Search Input
  │   → useDebounce(searchQuery, 300ms)
  │   → searchComponents(components, query) from utils/diff.ts
  │   → Filters by name/type/ID
  │
  ├── Sort Headers
  │   → toggleSort(column)
  │   → sortComponents(components, sortBy, sortOrder) from utils/diff.ts
  │
  └── Filter State (from DiffFilters)
      → filterByStatus(components, activeFilter) from utils/diff.ts
      → Returns filtered list
```

---

## State Management

### authStore (Zustand + localStorage)
**Key**: `boomi-auth-storage`
**State**: username, apiToken, accountId, baseUrl, isAuthenticated
**Actions**: setCredentials(), clearCredentials()
**Persistence**: Yes (localStorage)

### selectionStore (Zustand)
**State**:
- Data: packagedComponents[], environments[]
- Selection: selectedPackageId, selectedEnvironmentId
- Loading: isLoadingPackages, isLoadingEnvironments
- Errors: packagesError, environmentsError

**Actions**:
- fetchPackagedComponents()
- fetchEnvironments()
- setSelectedPackage(id)
- setSelectedEnvironment(id)
- clearSelection()
- reset()

### diffStore (Zustand)
**State**:
- manifest: PackagedComponentManifest | null
- diffResult: DiffResult | null
- Loading: isLoadingManifest, isLoadingDiff
- error: string | null

**Actions**:
- fetchManifestAndDiff(packageId, environmentId)
- clearDiff()
- reset()

---

## API Endpoints

**Base URL**: `https://api.boomi.com/api/rest/v1/{accountId}`

**Authentication**: HTTP Basic Auth (username:apiToken, base64 encoded)

**Endpoints Used**:
- `GET /Account` - Test connection
- `GET /PackagedComponent` - List packages
- `GET /PackagedComponent/{id}` - Get package details
- `GET /PackagedComponent/{id}/ComponentManifest` - Get component IDs in package
- `POST /Environment/query` - List environments with QueryFilter
- `GET /Environment/{id}` - Get environment details
- `POST /ComponentDiffRequest` - Request diff comparison

**Headers**:
- `Accept: application/json`
- `Content-Type: application/json`
- `Authorization: Basic {base64(username:apiToken)}`

**Example POST Query Body** (Environment):
```json
{
  "QueryFilter": {
    "expression": {
      "operator": "IS_NOT_NULL",
      "property": "name"
    }
  }
}
```

---

## Styling & Theme

**Tailwind CSS v4** with custom diff status colors:

### Custom Color Scheme
- **Added**: Green (`diff-added-*`)
- **Modified**: Yellow (`diff-modified-*`)
- **Removed**: Red (`diff-removed-*`)
- **Unchanged**: Gray (`diff-unchanged-*`)

### Design Patterns
- **Glassmorphism**: Backdrop blur, semi-transparent backgrounds (ConfigPage)
- **Gradients**: Blue→Indigo→Purple backgrounds, gradient buttons
- **Cards**: White bg, gray borders, subtle shadows
- **Status Badges**: Color-coded with border and text
- **Focus States**: Purple/blue rings for accessibility

### Responsive Breakpoints
- Mobile-first approach
- Breakpoints: sm (640px), md (768px), lg (1024px)
- Grid adjustments: 1→2→5 columns for stat cards

---

## Scripts

```bash
npm run dev      # Start Vite dev server (localhost:5173)
npm run build    # TypeScript check + production build
npm run preview  # Preview production build locally
npm run lint     # Run ESLint
npm run format   # Format code with Prettier
```

---

## Configuration Files

- **TypeScript**: [tsconfig.json](../tsconfig.json) - Strict mode, path aliases (@/*)
- **Vite**: [vite.config.ts](../vite.config.ts) - React plugin, path aliases, API proxy
- **Prettier**: [.prettierrc](../.prettierrc) - No semi, single quotes, 2-space indent
- **Playwright**: [playwright.config.ts](../playwright.config.ts) - E2E testing setup

---

## File Statistics

| Category | Count | Location |
|----------|-------|----------|
| **Total Components** | 17 | src/components/ |
| UI Components | 3 | src/components/ui/ |
| Form Components | 1 | src/components/forms/ |
| Selection Components | 3 | src/components/selection/ |
| Diff Components | 5 | src/components/diff/ |
| Core Components | 2 | src/components/ (root) |
| **Pages** | 2 | src/pages/ |
| **Services** | 5 | src/services/boomi/ |
| **Stores** | 3 | src/store/ |
| **Type Definitions** | 2 | src/types/ |
| **Utilities** | 1 | src/utils/ |
| **Hooks** | 1 | src/hooks/ |
| **Tests** | 1 | tests/ |

---

## Dependencies

### Production (14)
- **React**: react, react-dom, react-router-dom
- **State**: zustand (+ persist middleware)
- **Forms**: react-hook-form, @hookform/resolvers, zod
- **HTTP**: axios
- **UI**: lucide-react, @tailwindcss/forms, tailwindcss, autoprefixer

### Development (22)
- **Testing**: @playwright/test
- **TypeScript**: typescript, @types/* packages
- **Linting**: eslint, @typescript-eslint/*, eslint-plugin-react-*
- **Build**: vite, @vitejs/plugin-react
- **Code Quality**: prettier
- **PostCSS**: postcss plugins

---

## Security Features

1. **Protected Routes**: ProtectedRoute component checks authentication
2. **LocalStorage**: Credentials stored only in browser
3. **Basic Auth**: Standard HTTP Basic Auth (base64 encoded)
4. **Session Expiry**: 401 responses trigger auto-logout
5. **No Third-Party Services**: Direct browser→Boomi API communication
6. **HTTPS Required**: Production deployment enforces HTTPS

---

## Maintenance Notes

### When Adding New Features
1. **New Page**: Add to src/pages/, update App.tsx routes
2. **New Component**: Add to appropriate subfolder in src/components/
3. **New API Service**: Add to src/services/boomi/, update types in src/types/
4. **New State**: Add Zustand store to src/store/
5. **New Types**: Add to src/types/boomi.ts or diff.ts
6. **New Utility**: Add to src/utils/

### When Modifying Structure
**UPDATE THIS FILE** to reflect changes in directory structure, file locations, or data flows.

---

**Navigation**: [Back to Architecture Overview](ARCHITECTURE.md) | [Project Root](../)