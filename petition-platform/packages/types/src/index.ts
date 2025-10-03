// Core Domain Types
export interface User {
  id: string;
  email: string;
  verified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Petition {
  id: string;
  title: string;
  description: string;
  targetSignatures: number;
  currentSignatures: number;
  status: PetitionStatus;
  createdBy: string;
  createdAt: Date;
  expiresAt?: Date;
}

export enum PetitionStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  CLOSED = 'closed',
  SUBMITTED = 'submitted'
}

export interface Signature {
  id: string;
  petitionId: string;
  userId: string;
  signedAt: Date;
  cryptographicProof: string;
}

export interface Organization {
  id: string;
  name: string;
  verified: boolean;
  createdAt: Date;
}

// API Response Types
export interface ApiResponse<T> {
  data?: T;
  error?: ApiError;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
  };
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

// Verification Types
export interface VerificationResult {
  valid: boolean;
  userId: string;
  timestamp: number;
  signature: string;
}

export interface KYCVerification {
  userId: string;
  provider: 'stripe' | 'persona' | 'jumio' | 'veriff';
  status: 'pending' | 'approved' | 'rejected';
  verifiedAt?: Date;
  expiresAt?: Date;
}
