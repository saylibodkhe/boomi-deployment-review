# Boomi Deployment Review

A modern web application for comparing Boomi packaged components between environments. Built with React, TypeScript, and Tailwind CSS.

## Features

- **Secure Authentication**: Configure Boomi API credentials with secure browser-based storage
- **Package Selection**: Browse and search through packaged components
- **Environment Selection**: Select target environments for comparison
- **Component Diff**: Detailed comparison showing added, modified, removed, and unchanged components
- **Visual Diff Display**: Color-coded table with expandable rows showing property-level changes
- **Advanced Filtering**: Filter components by status (added/modified/removed/unchanged)
- **Search & Sort**: Full-text search and sortable columns
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices

## Technology Stack

- **Frontend Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS v4 with custom diff color scheme
- **State Management**: Zustand with localStorage persistence
- **Routing**: React Router v6
- **HTTP Client**: Axios with interceptors
- **Form Management**: react-hook-form with Zod validation
- **Icons**: Lucide React

## Prerequisites

- Node.js 20.16.0 or higher
- npm 10.9.2 or higher
- Boomi API credentials (username, API token, base URL)

## Getting Started

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd boomi-deployment-review
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser to [http://localhost:5173](http://localhost:5173)

### Configuration

On first launch, you'll be prompted to enter your Boomi API credentials:

- **Username**: Your Boomi account username (email)
- **API Token**: Your Boomi API token (acts as password for Basic Auth)
- **Base URL**: Your Boomi API endpoint
  - Format: `https://api.boomi.com/api/rest/v1/your_account_id`
  - Example: `https://api.boomi.com/api/rest/v1/boomi_adambedenbaugh-WI542T`

Credentials are stored securely in your browser's localStorage and never sent to third parties.

## Usage

### 1. Configure Credentials

- Enter your Boomi API credentials on the configuration page
- Click "Test Connection & Save" to verify and save your credentials
- On success, you'll be redirected to the comparison page

### 2. Select Components

- **Select Packaged Component**: Choose the package you want to deploy (e.g., planned production release)
- **Select Environment**: Choose the target environment to compare against (e.g., current production)
- Use the search feature to quickly find specific packages or environments

### 3. Compare

- Click the "Compare" button to fetch and analyze differences
- The app will:
  1. Fetch the component manifest from the packaged component
  2. Request a diff comparison against the selected environment
  3. Display the results in a detailed table

### 4. Analyze Results

- **Summary Cards**: View statistics (total, added, modified, removed, unchanged)
- **Filter**: Filter components by status using the filter buttons
- **Search**: Use the search bar to find specific components by name, type, or ID
- **Sort**: Click column headers to sort by name, type, or status
- **Expand Details**: Click the arrow icon to view property-level changes
- **Copy Values**: Copy old or new values to clipboard for further analysis

## Project Structure

```
boomi-deployment-review/
├── src/
│   ├── components/
│   │   ├── ui/              # Reusable UI components
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   └── Select.tsx
│   │   ├── forms/           # Form components
│   │   │   └── ConfigForm.tsx
│   │   ├── selection/       # Selection components
│   │   │   ├── PackageSelector.tsx
│   │   │   ├── EnvironmentSelector.tsx
│   │   │   └── SelectionSummary.tsx
│   │   ├── diff/            # Diff display components
│   │   │   ├── DiffSummary.tsx
│   │   │   ├── DiffFilters.tsx
│   │   │   ├── DiffTable.tsx
│   │   │   ├── DiffRow.tsx
│   │   │   └── DiffDetail.tsx
│   │   ├── ErrorBoundary.tsx
│   │   └── ProtectedRoute.tsx
│   ├── pages/
│   │   ├── ConfigPage.tsx
│   │   └── ComparisonPage.tsx
│   ├── services/boomi/
│   │   ├── client.ts        # Axios client with auth
│   │   ├── packaged-component.ts
│   │   ├── environment.ts
│   │   ├── manifest.ts
│   │   └── diff.ts
│   ├── store/
│   │   ├── authStore.ts     # Authentication state
│   │   ├── selectionStore.ts # Package/environment selection
│   │   └── diffStore.ts     # Diff results state
│   ├── types/
│   │   ├── boomi.ts         # Boomi API types
│   │   └── diff.ts          # Diff types
│   ├── hooks/
│   │   └── useDebounce.ts
│   ├── utils/
│   │   └── diff.ts          # Diff utilities
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── package.json
├── vite.config.ts
├── postcss.config.js
├── tsconfig.json
└── README.md
```

## API Integration

### Boomi Platform API Endpoints

The application integrates with the following Boomi Platform API endpoints:

1. **GET /PackagedComponent** - List all packaged components
2. **GET /Environment** - List all environments
3. **GET /PackagedComponent/{id}/ComponentManifest** - Get component manifest
4. **POST /ComponentDiffRequest** - Request component diff

### Authentication

The app uses HTTP Basic Authentication with your Boomi username and API token:
- Header: `Authorization: Basic base64(username:apiToken)`
- Injected automatically via Axios interceptors

## Color Scheme

The diff display uses a color-coded system for quick visual scanning:

- **Added Components**: Green (`bg-green-50`, `text-green-800`)
- **Modified Components**: Yellow (`bg-yellow-50`, `text-yellow-800`)
- **Removed Components**: Red (`bg-red-50`, `text-red-800`)
- **Unchanged Components**: Gray (`bg-gray-50`, `text-gray-600`)

## Development

### Available Scripts

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run ESLint
npm run lint

# Format code with Prettier
npm run format
```

### Environment Variables

This app doesn't require environment variables. All configuration is done through the UI and stored in browser localStorage.

## Deployment

### Static Hosting

This is a static single-page application (SPA) that can be deployed to any static hosting service:

**Recommended Hosts:**
- Netlify
- Vercel
- GitHub Pages
- Cloudflare Pages

### Build & Deploy Steps

1. Build the production bundle:
```bash
npm run build
```

2. The build output will be in the `dist/` directory

3. Configure your hosting provider:
   - Set the build directory to `dist`
   - Configure SPA routing (redirect all routes to `index.html`)
   - Enable HTTPS

### Example: Netlify Configuration

Create a `netlify.toml` file:

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

## Security Considerations

- Credentials are stored in browser localStorage (never sent to third parties)
- Basic Auth credentials are base64-encoded (standard HTTP Basic Auth)
- App requires HTTPS in production
- Automatic logout on 401 (Unauthorized) responses
- No server-side component = reduced attack surface

## Browser Support

- Chrome/Edge (latest 2 versions)
- Firefox (latest 2 versions)
- Safari (latest 2 versions)

## Troubleshooting

### Connection Test Fails

- Verify your Boomi API base URL is correct
- Check that your API token is valid and not expired
- Ensure your firewall allows connections to `api.boomi.com`

### CORS Errors

If you encounter CORS errors:
1. Verify the Boomi API supports CORS for browser requests
2. If not, you may need to add a simple Express.js proxy server
3. Contact Boomi support to enable CORS for your account

### Components Not Loading

- Check browser console for errors
- Verify API credentials are saved (check localStorage: `boomi-auth-storage`)
- Try logging out and reconfiguring credentials

## Future Enhancements

Potential features for future releases:

- Screenshot comparison using Playwright
- Export diff results (JSON, CSV, PDF)
- Comparison history and audit trail
- Side-by-side code diff view with Monaco editor
- Batch comparison of multiple packages
- Email notifications for changes
- Dark mode support

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

[MIT License](LICENSE)

## Support

For issues or questions:
- Open an issue on GitHub
- Contact your Boomi administrator for API access questions

## Acknowledgments

- Built with [Vite](https://vitejs.dev/)
- Styled with [Tailwind CSS](https://tailwindcss.com/)
- Icons from [Lucide](https://lucide.dev/)
- State management with [Zustand](https://zustand-demo.pmnd.rs/)
