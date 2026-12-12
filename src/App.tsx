import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AnimeDiceGame } from './components/AnimeDiceGame';

export function App() {
  return (
    <ErrorBoundary>
      <AnimeDiceGame />
    </ErrorBoundary>
  );
}

export default App;
