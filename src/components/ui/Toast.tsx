import React from 'react';
import { Toaster as HotToaster } from 'react-hot-toast';

export const Toaster: React.FC = () => {
  return (
    <HotToaster
      position="bottom-right"
      toastOptions={{
        duration: 3000,
        style: {
          background: '#163525',
          color: '#FFFFFF',
          borderRadius: '10px',
          fontSize: '14px',
          padding: '12px 16px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
        },
        success: {
          iconTheme: { primary: '#C89B45', secondary: '#163525' },
        },
        error: {
          style: { background: '#991B1B', color: '#FFFFFF' },
        },
      }}
    />
  );
};
