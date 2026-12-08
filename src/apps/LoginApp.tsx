import React from 'react';
import { AppProviders } from '../components/providers/AppProviders';
import { LoginForm } from '../components/forms/LoginForm';

export const LoginApp: React.FC = () => {
  return (
    <AppProviders>
      <LoginForm />
    </AppProviders>
  );
};
