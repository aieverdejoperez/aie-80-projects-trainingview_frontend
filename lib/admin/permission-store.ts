// Admin permission store · Zustand — derivado de session.user.role.
// Server-side es source de verdad — esto es UI affordance (esconder botones, redirects).

'use client';

import { create } from 'zustand';
import { ADMIN_ROLE_PERMISSIONS, type AdminPermission, type AdminRole } from './types';

type AdminPermissionState = {
  role: AdminRole | null;
  setRole(role: AdminRole | null): void;
  has(p: AdminPermission): boolean;
  hasAny(...ps: AdminPermission[]): boolean;
  hasAll(...ps: AdminPermission[]): boolean;
};

export const useAdminPermissionStore = create<AdminPermissionState>((set, get) => ({
  role: null,
  setRole(role) {
    set({ role });
  },
  has(p) {
    const { role } = get();
    if (!role) return false;
    return ADMIN_ROLE_PERMISSIONS[role].has(p);
  },
  hasAny(...ps) {
    const { has } = get();
    return ps.some((p) => has(p));
  },
  hasAll(...ps) {
    const { has } = get();
    return ps.every((p) => has(p));
  },
}));
