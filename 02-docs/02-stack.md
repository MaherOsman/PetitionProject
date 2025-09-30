***ALL SUBJECT TO CHANGE/REVISION***
### Frontend Layer
Framework: Vite+React
State Management: TBD (TanStack/Zustand)
UI Components: TBD
Form Handling: React Hook Form +validation
GraphQL Client: Apollo possibly

### Backend Layer
Runtime: Bun
API Framework: Elysia
Graph QL Layer: Pothos Graph QL (code-first schema)
OCaml Services: 
	- verification algo
	- pattern recognition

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

### Infrastructure
Frontend Hosting: TBD (Vercel)
Backend Hosting: TBD (Fly.io for native bun support)
Database: Supabase Cloud maybe?
CDN: TBD (cloudflare **throw up emoji**)
Ad Infrastructure: Google?
Monitoring: Sentry (error tracking), Grafana/Prometheus (metrics)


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