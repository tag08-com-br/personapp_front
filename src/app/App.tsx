/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { PersonappProvider } from './PersonappContext';
import { RoleBasedRouter } from './RoleBasedRouter';

export default function App() {
  return (
    <PersonappProvider>
      <RoleBasedRouter />
    </PersonappProvider>
  );
}
