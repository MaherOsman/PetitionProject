import React from 'react';
import type { Petition } from '@petition-platform/types';

interface PetitionCardProps {
  petition: Petition;
  onSign?: (petitionId: string) => void;
}

export function PetitionCard({ petition, onSign }: PetitionCardProps) {
  const progress = (petition.currentSignatures / petition.targetSignatures) * 100;
  
  return (
    <div style={{
      border: '1px solid #e5e7eb',
      borderRadius: '8px',
      padding: '1.5rem',
      marginBottom: '1rem',
    }}>
      <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
        {petition.title}
      </h3>
      
      <p style={{ color: '#6b7280', marginBottom: '1rem' }}>
        {petition.description.substring(0, 150)}...
      </p>
      
      <div style={{ marginBottom: '1rem' }}>
        <div style={{
          width: '100%',
          height: '8px',
          backgroundColor: '#e5e7eb',
          borderRadius: '4px',
          overflow: 'hidden',
        }}>
          <div style={{
            width: `${progress}%`,
            height: '100%',
            backgroundColor: '#3b82f6',
            transition: 'width 0.3s',
          }} />
        </div>
        <p style={{ fontSize: '0.875rem', color: '#6b7280', marginTop: '0.5rem' }}>
          {petition.currentSignatures.toLocaleString()} of {petition.targetSignatures.toLocaleString()} signatures
        </p>
      </div>
      
      {onSign && (
        <button
          onClick={() => onSign(petition.id)}
          style={{
            backgroundColor: '#3b82f6',
            color: 'white',
            padding: '0.5rem 1rem',
            borderRadius: '4px',
            border: 'none',
            cursor: 'pointer',
            fontWeight: '600',
          }}
        >
          Sign Petition
        </button>
      )}
    </div>
  );
}
