import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';
import { Button } from '../../components/ui';

export const AdminUnauthorizedPage: React.FC = () => {
  return (
    <div className="text-center space-y-4 py-4">
      <div className="h-14 w-14 rounded-full bg-red-50 text-error mx-auto flex items-center justify-center">
        <ShieldOff className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-bold text-text-primary">Unauthorized Access</h1>
      <p className="text-sm text-text-secondary">
        You do not have an active administrator session. Please sign in with authorized credentials.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Link to="/admin/login">
          <Button>Admin Login</Button>
        </Link>
        <Link to="/">
          <Button variant="outline">Back to Storefront</Button>
        </Link>
      </div>
    </div>
  );
};
