import { Elysia } from 'elysia';
import type { User } from '@petition-platform/types';

const app = new Elysia()
  .get('/', () => ({
    message: 'Petition Platform API',
    version: '1.0.0',
    status: 'running',
  }))
  .get('/health', () => ({
    status: 'healthy',
    timestamp: new Date().toISOString(),
  }))
  .get('/api/users', (): User[] => {
    // Mock data for now
    return [
      {
        id: '1',
        email: 'demo@example.com',
        verified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
  })
  .listen(4000);

console.log(
  `🚀 API is running at http://${app.server?.hostname}:${app.server?.port}`
);
