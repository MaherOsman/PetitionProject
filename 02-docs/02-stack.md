***ALL SUBJECT TO CHANGE/REVISION***
### Frontend Layer
Framework: Vite+React
State Management: TBD/Redux Roolkit Query (TanStack/Zustand)
UI Components/Framework: TBD (https://ui.shadcn.com/)
Form Handling: React Hook Form +validation
GraphQL Client: Apollo possibly

**Mobile Application**
- **Framework**: Flutter
    - Rationale: Single codebase for iOS and Android, native performance, excellent UI toolkit
    - Language: Dart
    **State Management**:
- Riverpod (recommended for Flutter apps)
- Alternative: Provider or Bloc pattern
- **Local Storage**:
    - Hive or Isar (encrypted local database)
    - flutter_secure_storage (sensitive data like tokens)
- **Biometric Auth**: local_auth package (Face ID, Touch ID, fingerprint)
- **Camera**: camera + image_picker (ID verification, selfie capture)
- **Location Services**: geolocator (jurisdiction matching)
- **Push Notifications**:
    - Firebase Cloud Messaging (FCM)
    - Integration with backend notification system
- **Deep Linking**: uni_links (share petition links that open app)
- **Offline Support**:
    - Cache petition data locally
    - Queue signatures for sync when online
    - Optimistic UI updates
### Backend Layer
Runtime: Bun
API Framework: Elysia
Graph QL Layer: Pothos Graph QL (code-first schema)
OCaml Services: 
	- verification algo
	- pattern recognition
	- **Compiled to multiple targets**:
		- **WASM**: For web frontend
		- **Native (Linux/macOS)**: For backend services
		- **Native Libraries (iOS/Android)**: Via Flutter FFI for mobile
	    - iOS: .framework or .dylib
	    - Android: .so (shared object)

### Data Layer
Primary Database: PostgreSQL(SupaBase)
	-Row level security (multi tenant iso)
	- PostGIS for geographic petition routing
	- Full text search
Caching: Redis
	- Session Management
	- GraphQL query caching
	- Rate limiting counters
	- Real-time petition signature count
Search index: PostgreS full text
File Storage: Supabase Storage (encrypted at rest)
	- ID verification documents (temp storage)
	- Organization assets 

### Security and Auth
Primary Auth: Supabase
	- JWT based authentication
	- OAuth provider (TBD)
	- Magic Link?
Identity Verification: Integration with third party KYC (outsource identity verification)
	- Persona, Stripe Identity, Jumio, Veriff.....
	- Govt ID, Liveness detection
	- Stored as encrypted verifcation (never raw documents)
Signature Security:
	- challenging Ed25519 cryptographic signatures per petition signature
	- OCaml based signature verification
	- Merkle Tree for batch verification
**Mobile-Specific Security**:
	-Biometric authentication (Face ID, Touch ID, fingerprint)
	-Certificate pinning for API calls
	-Encrypted local storage (flutter_secure_storage)
	-Root/jailbreak detection (optional, based on risk tolerance)
### Infrastructure
Frontend Hosting: TBD (AWS (NO VERCEL))
Backend Hosting: TBD (Fly.io for native bun support)
Database: Supabase Cloud maybe?
CDN: TBD (cloudflare **throw up emoji**)
Ad Infrastructure: Google?
Monitoring: Sentry (error tracking), Grafana/Prometheus (metrics)
### Development Tools

- **Monorepo**: Turborepo
- **Package Manager**: Bun (backend/web), pub (Flutter)
- **Type Generation**:
    - Supabase CLI (database types)
    - GraphQL Code Generator (web)
    - ferry_generator or graphql_codegen (Flutter)
- **Testing**:
    - **Web**: Vitest (unit tests), Playwright (e2e tests)
    - **Mobile**: flutter_test (unit/widget tests), integration_test (e2e)
    - **Backend**: Vitest (unit tests)
    - **Load Testing**: K6
- **CI/CD**:
    - GitHub Actions (primary pipeline)
    - Fastlane (mobile deployment automation)
    - Codemagic (alternative mobile CI/CD)
- **Code Quality**:
    - ESLint + Prettier (TypeScript/JavaScript)
    - dart analyze + dart format (Flutter)
    - Shared commit hooks via Husky
### Why OCaml?

1. **Verification Logic**: Type safety for critical signature verification
2. **Pattern Recognition**: Efficient implementation of fraud detection algorithms
3. **Cryptography**: Strong type system prevents cryptographic implementation errors
4. **Performance**: Native compilation for backend, WASM for frontend critical paths
### Why GraphQL?

1. **Flexible Queries**: Clients fetch exactly what they need
2. **Type Safety**: Schema-first development with code generation
3. **Real-time**: Subscriptions for live signature updates
4. **Caching**: Intelligent client-side caching reduces server load
5. **Mobile Friendly**: Single endpoint, reduced payload sizes

### Why Supabase?

1. **RLS**: Database-level security for multi-tenant isolation
2. **Real-time**: Built-in subscriptions for live updates
3. **Auth Integration**: JWT validation at database level
4. **Storage**: Encrypted file storage with access policies
5. **PostGIS**: Geographic queries for jurisdiction routing