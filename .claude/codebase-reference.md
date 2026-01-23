# Codebase Reference for Claude

**Purpose**: This file tells Claude where to find comprehensive codebase documentation and when to update it.

---

## IMPORTANT: Read This First

Before making changes to the codebase, **ALWAYS** check these documentation files first:

1. **[docs/CODEBASE-STRUCTURE.md](../docs/CODEBASE-STRUCTURE.md)** - Complete file/folder reference
2. **[docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md)** - System design and patterns
3. **[README-CODEBASE-MAP.md](../README-CODEBASE-MAP.md)** - Quick navigation guide

These files contain:
- Complete directory structure
- Quick reference for all components, services, stores
- Data flow diagrams
- Architecture patterns
- Security considerations
- Extension points

---

## When to Update Documentation

### Update docs/CODEBASE-STRUCTURE.md when:
- [ ] Adding/removing files or directories
- [ ] Moving components to different locations
- [ ] Adding new component categories (new folder in components/)
- [ ] Changing the directory structure
- [ ] Adding new services, stores, or utilities
- [ ] Modifying file statistics (component counts, etc.)

### Update docs/ARCHITECTURE.md when:
- [ ] Changing state management patterns
- [ ] Modifying API integration approach
- [ ] Adding new design patterns
- [ ] Changing data flow
- [ ] Adding/removing dependencies
- [ ] Making security-related changes
- [ ] Modifying build/deployment process
- [ ] Changing component communication patterns

### Update README-CODEBASE-MAP.md when:
- [ ] Adding new documentation files
- [ ] Changing documentation organization
- [ ] Adding new "Quick Navigation" sections

---

## How to Update

1. **Read the current documentation** to understand what needs to change
2. **Make your code changes**
3. **Update the relevant documentation file(s)** to reflect changes
4. **Update the "Last Updated" date** at the top of each modified doc
5. **Verify cross-references** between docs are still valid

---

## Quick File Locations

**When user asks about:**
- "Where is authentication?" → See [docs/CODEBASE-STRUCTURE.md#authentication--security](../docs/CODEBASE-STRUCTURE.md#authentication--security)
- "How does diff work?" → See [docs/CODEBASE-STRUCTURE.md#diff-visualization](../docs/CODEBASE-STRUCTURE.md#diff-visualization)
- "What's the architecture?" → See [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md)
- "Where is component X?" → See [docs/CODEBASE-STRUCTURE.md#quick-reference-key-files-by-feature](../docs/CODEBASE-STRUCTURE.md#quick-reference-key-files-by-feature)

---

## Project Statistics (Keep Updated)

**Last Count**: 2026-01-22

| Category | Count |
|----------|-------|
| Total Components | 17 |
| Pages | 2 |
| Services | 5 |
| Stores | 3 |
| Type Definitions | 2 |
| Utilities | 1 |
| Hooks | 1 |

---

## File Tree Summary (High-Level)

```
src/
├── components/ (17 total)
│   ├── ui/ (3)
│   ├── forms/ (1)
│   ├── selection/ (3)
│   ├── diff/ (5)
│   └── core (2)
├── pages/ (2)
├── services/boomi/ (5)
├── store/ (3)
├── types/ (2)
├── utils/ (1)
└── hooks/ (1)
```

---

**Last Updated**: 2026-01-22 (Updated Environment service to use POST query)

## Recent Changes
- 2026-01-22: Environment service now uses `POST /Environment/query` with QueryFilter instead of `GET /Environment`
- Added `Accept: application/json` header to Boomi API client
- Updated type definitions to include `@type` field from Boomi responses
- Documented response structure: environment `id` is used for API calls, `name` is displayed in UI