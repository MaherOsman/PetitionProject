import SchemaBuilder from '@pothos/core';
import type { User, Petition } from '@petition-platform/types';

// Schema builder
const builder = new SchemaBuilder({});

// User type
builder.objectType('User', {
  fields: (t) => ({
    id: t.exposeID('id'),
    email: t.exposeString('email'),
    verified: t.exposeBoolean('verified'),
    createdAt: t.field({
      type: 'String',
      resolve: (user: User) => user.createdAt.toISOString(),
    }),
  }),
});

// Petition type
builder.objectType('Petition', {
  fields: (t) => ({
    id: t.exposeID('id'),
    title: t.exposeString('title'),
    description: t.exposeString('description'),
    targetSignatures: t.exposeInt('targetSignatures'),
    currentSignatures: t.exposeInt('currentSignatures'),
    status: t.exposeString('status'),
    createdBy: t.exposeString('createdBy'),
    createdAt: t.field({
      type: 'String',
      resolve: (petition: Petition) => petition.createdAt.toISOString(),
    }),
  }),
});

// Query type
builder.queryType({
  fields: (t) => ({
    hello: t.string({
      resolve: () => 'Hello from Petition Platform GraphQL!',
    }),
  }),
});

// Build schema
export const schema = builder.toSchema();
