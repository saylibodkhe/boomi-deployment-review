# Codebase Documentation

This project maintains comprehensive documentation to help developers understand the codebase structure and architecture.

## Documentation Files

All documentation is located in the [docs/](docs/) directory:

### [Codebase Structure Reference](docs/CODEBASE-STRUCTURE.md)
**Complete file and folder map** - Quick reference for finding any file, component, or functionality in the codebase.

Use this when you need to:
- Find where a specific feature is implemented
- Understand the directory organization
- Locate specific components or services
- Navigate the codebase quickly

### [Architecture Overview](docs/ARCHITECTURE.md)
**High-level system design** - Explains how the application is structured, design patterns used, and key architectural decisions.

Use this when you need to:
- Understand the overall system design
- Learn about state management patterns
- Understand data flow and API integration
- Plan new features or modifications
- Onboard new developers

---

## Quick Navigation

### By Task

| I want to... | Go to... |
|-------------|----------|
| Find where a specific feature is | [Codebase Structure → Quick Reference](docs/CODEBASE-STRUCTURE.md#quick-reference-key-files-by-feature) |
| Understand how authentication works | [Architecture → Authentication](docs/ARCHITECTURE.md#authentication) |
| Learn about state management | [Architecture → State Management](docs/ARCHITECTURE.md#state-management-architecture) |
| See the component hierarchy | [Codebase Structure → Component Hierarchy](docs/CODEBASE-STRUCTURE.md#component-hierarchy) |
| Understand data flow | [Architecture → Data Flow](docs/ARCHITECTURE.md#data-flow) |
| Find API integration details | [Architecture → API Integration](docs/ARCHITECTURE.md#api-integration-strategy) |
| Learn about styling/theming | [Codebase Structure → Styling](docs/CODEBASE-STRUCTURE.md#styling--theme) |
| Plan a new feature | [Architecture → Extensibility Points](docs/ARCHITECTURE.md#extensibility-points) |

### By File Location

```
src/
├── components/       → UI components (17 total)
│   ├── ui/          → Base components (Button, Input, Select)
│   ├── forms/       → Form components (ConfigForm)
│   ├── selection/   → Selection components (Package, Environment)
│   └── diff/        → Diff display components (Table, Detail, etc)
├── pages/           → Route pages (Config, Comparison)
├── services/        → API services (Boomi API integration)
├── store/           → Zustand stores (auth, selection, diff)
├── types/           → TypeScript definitions
├── utils/           → Utility functions
└── hooks/           → Custom React hooks
```

For the complete file tree with descriptions, see [Codebase Structure → Directory Structure](docs/CODEBASE-STRUCTURE.md#directory-structure).

---

## Maintaining Documentation

### When to Update

**Update the documentation when:**
1. Adding new files or directories
2. Refactoring major components
3. Changing state management patterns
4. Adding new API endpoints
5. Modifying data flows
6. Making architectural decisions

### Which File to Update

| Change Type | Update File |
|-------------|-------------|
| File/folder structure changes | [CODEBASE-STRUCTURE.md](docs/CODEBASE-STRUCTURE.md) |
| Component locations | [CODEBASE-STRUCTURE.md](docs/CODEBASE-STRUCTURE.md) |
| Design pattern changes | [ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Data flow changes | [ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| State management changes | [ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| API integration changes | [ARCHITECTURE.md](docs/ARCHITECTURE.md) |

### How to Update

1. Edit the relevant markdown file in [docs/](docs/)
2. Update the "Last Updated" date at the top
3. Add notes about what changed
4. Ensure cross-references between docs remain valid

---

## About This Project

**Boomi Deployment Review** is a React TypeScript SPA that compares Boomi packaged components between environments with detailed property-level diff visualization.

**Tech Stack**: React 18, TypeScript, Vite, Tailwind CSS 4, Zustand, Axios

For more details, see [Architecture Overview](docs/ARCHITECTURE.md#system-overview).

---

**Last Updated**: 2026-01-22