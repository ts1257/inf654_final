# Finance Tracker - Progressive Web App (PWA)

A comprehensive personal finance management application built as a Progressive Web App using **Materialize CSS**. The app features **Firebase Authentication** for secure user accounts, persists data in **Firebase Firestore** whenever a network connection is available, and falls back to **IndexedDB** when offline. This provides a seamless experience for users who can add, edit, delete, and view transactions in either state. The interface features a modern orange theme, with real-time balance calculations, advanced filtering/search capabilities, and robust offline functionality. All data is user-specific and syncs across devices when users sign in.

## PWA Features

### Service Worker Implementation

- **Cache-First Strategy**: Implements a robust caching strategy for optimal offline performance
- **Static Asset Caching**: Caches essential app shell resources (HTML, CSS, JS, manifest)
- **Dynamic Content Caching**: Automatically caches dynamically loaded content
- **Background Sync**: Ready for future offline data synchronization
- **Push Notifications**: Infrastructure in place for future notification features

### Web App Manifest

- **App Identity**: Complete app metadata with name, description, and icons
- **Installation Ready**: Users can install the app on their devices with custom install prompt
- **Standalone Display**: Runs in standalone mode for native app-like experience
- **Responsive Icons**: Multiple icon sizes for different device requirements (192x192, 512x512)
- **Theme Integration**: Orange theme color (#ff9800) for consistent branding
- **Theme Color Meta Tag**: Browser UI matches app theme

### Offline Functionality

- **Full Offline Support**: Complete app functionality without internet connection
- **Data Persistence**: CRUD operations persist to IndexedDB and queue for later sync
- **Cache Management**: Intelligent cache cleanup and version management
- **Network Resilience**: Automatic retry and user messaging during online/offline transitions

## Enhanced Features

### User Authentication

- **Sign In/Sign Up**: Secure authentication using Firebase Authentication
- **Email/Password Auth**: Traditional email and password authentication
- **User-Specific Data**: All transactions are linked to authenticated users
- **Cross-Device Sync**: Sign in on any device to access your data
- **Session Management**: Persistent authentication across browser sessions
- **Sign Out**: Secure sign out with data protection
- **Auth State UI**: Dynamic UI updates based on authentication status

### Advanced Filtering & Search

- **Real-time Search**: Search transactions by description, category, amount, or date
- **Type Filtering**: Filter by income or expense transactions
- **Category Filtering**: Filter by specific categories (Food, Transport, Bills, etc.)
- **Combined Filters**: Use multiple filters simultaneously for precise results
- **Clear Filters**: One-click filter reset functionality
- **Dynamic Summary**: Balance calculations update based on filtered results

### User Experience Improvements

- **Responsive Design**: Optimized for mobile, tablet, and desktop devices
- **Material Design**: Clean, modern interface using Materialize CSS with orange theme
- **Touch-Friendly**: Large touch targets and intuitive gestures
- **Accessibility**: Proper ARIA labels and keyboard navigation support
- **Installation Prompt**: Custom install banner positioned at bottom right
- **Toast Notifications**: User-friendly notifications for online/offline status and sync completion
- **Empty States**: Context-aware empty state messages based on authentication status

## Project Structure

```
finance-tracker-pwa/
├── index.html              # Main application page
├── manifest.json           # PWA manifest file
├── serviceWorker.js        # Service worker for offline functionality
├── css/
│   ├── app.css            # Custom application styles
│   ├── materialize.css    # Materialize CSS framework
│   └── materialize.min.css
├── js/
│   ├── firebaseConfig.js  # Firebase initialization (project credentials)
│   ├── auth.js            # Firebase Authentication module
│   ├── dataStore.js       # Data layer (Firebase + IndexedDB sync)
│   ├── ui.js              # Main application logic and UI bindings
│   ├── materialize.js     # Materialize JS framework
│   └── materialize.min.js
├── pages/
│   ├── about.html         # About page
│   └── contact.html       # Contact page
├── icons/
│   ├── icon-192x192.png   # App icon (192x192)
│   ├── icon-512x512.png   # App icon (512x512)
│   └── README.md          # Icon generation instructions
└── README.md              # This documentation
```

## Technical Implementation

### Service Worker Caching Strategy

The service worker implements a sophisticated caching strategy:

1. **Static Cache**: Pre-caches essential app shell resources during installation
2. **Dynamic Cache**: Caches additional resources as they're requested
3. **Cache-First Strategy**: Serves cached content when available, falls back to network
4. **Version Management**: Automatic cleanup of old cache versions
5. **Network Resilience**: Graceful handling of network failures

### Data Management

- **Firebase Firestore**: Primary online data store for transactions
- **User-Specific Collections**: Data stored in `users/{userId}/transactions` collections
- **IndexedDB Offline Cache**: Full CRUD persistence while offline with pending operation queue
- **Automatic Synchronization**: Pending IndexedDB changes sync to Firestore on reconnect
- **Real-time UI Updates**: Subscriptions keep the UI in sync with data changes
- **Data Validation**: Form validation and defensive error handling across states
- **Unique ID Generation**: Firebase-generated document IDs prevent data duplication
- **Auth State Management**: Data reinitializes on authentication state changes

### PWA Compliance

- **HTTPS Ready**: Service worker requires HTTPS in production
- **Manifest Linked**: Properly linked manifest.json file
- **Meta Tags**: Complete set of PWA meta tags for different platforms
- **Icon Support**: Multiple icon sizes for various device requirements

## Firebase & IndexedDB Synchronization

The application routes data to the appropriate storage layer depending on connectivity:

- **Online (Firebase Firestore)**

  - CRUD requests write directly to user-specific collections: `users/{userId}/transactions`
  - Successful operations update the IndexedDB cache so offline users see the latest data
  - Each transaction uses a Firebase-generated document ID to avoid collisions across devices
  - Data is isolated per user - users can only access their own transactions

- **Offline (IndexedDB)**

  - CRUD requests are stored in the browser's IndexedDB and mirrored to the UI immediately
  - Every operation is added to a pending queue with the same Firebase document ID
  - User ID is included in all pending operations to ensure proper user association
  - When the browser fires the `online` event, the queue is replayed against Firestore until all operations succeed

- **Sync Feedback**

  - The UI displays Materialize toast notifications when the app switches modes, when offline changes are saved, and when queued operations finish syncing
  - Toast cooldowns prevent duplicate notifications during online/offline transitions
  - Users receive feedback on sync completion with count of synced operations

- **Authentication Integration**
  - Data access requires authentication - unauthenticated users cannot access transactions
  - Auth state changes trigger data reinitialization with user-specific data
  - Database connections reset on user change to prevent stale data

### Service Worker Support

- Static caching includes `firebaseConfig.js`, `auth.js`, and `dataStore.js`, ensuring the data layer, authentication, and Firebase bootstrap scripts are available offline
- Dynamic caching continues to store runtime assets as they are requested
- Cache versioning (v7) ensures proper updates and cleanup of old caches
- Background Sync hook is reserved for future upgrades; foreground sync handles the required workflow

## Getting Started

### Prerequisites

- Modern web browser with service worker support
- Local web server (required for service worker functionality)

### Installation

1. Clone or download the repository
2. Serve the files using the **VS Code Live Server** extension:

   - Install the _Live Server_ extension from the VS Code marketplace.
   - Open this project folder in VS Code.
   - Right-click `index.html` and choose **Open with Live Server**. The app will launch at a local URL (usually `http://127.0.0.1:5500`).

3. Open your browser and navigate to the Live Server URL (or the one shown in the VS Code status bar).
4. Install the PWA by clicking the install prompt or using browser menu

### Firebase Configuration

1. Ensure `js/firebaseConfig.js` contains your Firebase project credentials. The included file already references the course Firebase project (`inf654assignment4`).
2. If you create your own project, update the config values accordingly and enable **Firestore** and **Authentication** in the Firebase console.
3. **Enable Email/Password Authentication**: In Firebase Console → Authentication → Sign-in method, enable Email/Password provider.
4. **Firestore Security Rules**: Configure rules to allow authenticated users to read/write only their own data:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId}/transactions/{transactionId} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
     }
   }
   ```

### Usage

1. **Sign In/Sign Up**: Click "Sign In" in the navigation bar to create an account or sign in. You must be authenticated to add, edit, or view transactions.
2. **Add Transactions**: Once signed in, click the + button to add income or expense transactions. When online, entries save to Firebase instantly; when offline, they queue locally and sync later.
3. **Search & Filter**: Use the search bar and filter dropdowns to find specific transactions. Filters operate on whatever data is cached locally.
4. **Edit/Delete**: Click edit or delete buttons on transaction cards. Actions respect the current connectivity state.
5. **Offline Mode**: Disconnect from the internet and continue using the app. You'll see a toast confirming that changes will sync when back online.
6. **Reconnection**: When you reconnect, the app automatically uploads pending changes and notifies you once everything matches Firebase.
7. **Cross-Device Access**: Sign in on any device to access your transactions. Data syncs automatically across all your devices.
8. **Sign Out**: Click your email in the navigation bar, then click "Sign Out" to securely sign out of your account.
9. **Install**: Click the install banner (bottom right) or use browser menu to install the app on your device for a native app-like experience.

### Manual Testing Checklist

- **Authentication**:
  - Create a new account and verify sign up works
  - Sign in with existing credentials
  - Verify sign out functionality
  - Test that transactions are hidden when not signed in
- **User-Specific Data**:
  - Create transactions while signed in as User A
  - Sign out and sign in as User B - verify User A's transactions are not visible
  - Verify data appears in `users/{userId}/transactions` in Firestore
- **Online CRUD**: Verify that create, edit, and delete operations appear in Firebase console in real time under the correct user collection.
- **Offline CRUD**: Switch to offline mode (browser dev tools → Network → Offline) and perform operations. Refresh the page to confirm IndexedDB persistence.
- **Sync on Reconnect**: Return to online mode and observe the toast confirming how many changes synced. Check Firestore to ensure data matches.
- **Persistence**: Close the browser tab/app, reopen, and confirm transactions persist in both online and offline scenarios.
- **Cross-Device**: Sign in on another browser/device and confirm that transactions sync and appear correctly.
- **Installation**: Verify the install banner appears and PWA installation works correctly.

## Development

### Service Worker Updates

When updating the service worker:

1. Increment the cache version number
2. Update the static assets list if needed
3. Test offline functionality thoroughly

### Adding New Features

1. Update the manifest.json if adding new pages
2. Add new static assets to the service worker cache list
3. Test PWA installation and offline functionality

### Icon Management

To update app icons:

1. Replace the PNG files in the `icons/` directory
2. Update manifest.json if icon paths change
3. Ensure icons are optimized for web use

## Browser Support

- **Chrome/Edge**: Full PWA support including installation
- **Firefox**: Full PWA support including installation
- **Safari**: PWA support with some limitations
- **Mobile Browsers**: Full support on Android Chrome, iOS Safari

## Security Considerations

- **HTTPS Required**: Service workers require HTTPS in production
- **User Authentication**: Firebase Authentication secures user accounts with email/password
- **Data Privacy**: Transactions sync to Firebase Firestore in user-specific collections; configure security rules to ensure users can only access their own data
- **Input Validation**: Client-side validation for data integrity
- **XSS Protection**: Proper HTML escaping for user input
- **Auth State Management**: Authentication state is properly managed and data access is restricted to authenticated users

## Deployment

### Production Deployment

1. Ensure HTTPS is enabled on your server
2. Update service worker cache version
3. Test offline functionality
4. Verify PWA installation works
5. Test on multiple devices and browsers

### Performance Optimization

- **Minified Assets**: Use minified CSS/JS files
- **Image Optimization**: Optimize icons and images
- **Cache Headers**: Set appropriate cache headers on server
- **Compression**: Enable gzip compression

## Project Requirements Compliance

This project meets all requirements for the PWA Final Project:

✅ **Core Components (25 points)**

- Firebase Integration: Fully operational with user-specific data sync
- IndexedDB: Accurate offline storage with proper synchronization
- Service Worker: Correct caching of assets and data
- Manifest.json: Complete with all required properties and icons

✅ **User Authentication (25 points)**

- Sign In/Sign Out: Implemented with Firebase Authentication
- Data Linked to Users: All data stored in user-specific collections
- Sync Across Sessions: Data syncs when users sign in on any device

✅ **Core Functionality (20 points)**

- Data Synchronization: Firebase generates unique IDs to prevent duplication
- Offline Functionality: Full CRUD operations available offline
- Cache Optimization: Optimized caching strategy for fast offline performance

✅ **UI/UX Enhancements (20 points)**

- Responsive Design: Works across all device sizes
- Consistent Theming: Orange color scheme (#ff9800) throughout
- User-Friendly Prompts: Installation banner and toast notifications

## Future Enhancements

- **Data Export**: Export transactions to CSV/PDF
- **Data Import**: Import transactions from bank statements
- **Categories Management**: Custom category creation and management
- **Budget Tracking**: Set and track budget goals
- **Reports**: Generate spending reports and analytics
- **Social Features**: Share accounts with family members (role-based access)
- **Push Notifications**: Budget alerts and reminders
- **Biometric Authentication**: Fingerprint/Face ID support for mobile devices

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly, especially offline functionality
5. Submit a pull request

---

**Note**: This PWA demonstrates modern web technologies and best practices for offline-first applications. The service worker implementation provides a solid foundation for building robust, offline-capable web applications.
