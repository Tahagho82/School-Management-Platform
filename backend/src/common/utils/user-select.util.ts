/**
 * Centralized Safe User Select to prevent exposure of sensitive authentication credentials
 * (passwordHash, refreshTokenHash) across all relational queries and entity endpoints.
 */
export const SAFE_USER_SELECT = {
  id: true,
  username: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  role: true,
  isActive: true,
  schoolId: true,
  nationalCode: true,
  createdAt: true,
} as const;

export const SAFE_USER_MINIMAL_SELECT = {
  id: true,
  username: true,
  firstName: true,
  lastName: true,
  role: true,
} as const;
