/**
 * Cache-related Constants
 * Cache keys, TTL values, and prefixes
 */

/**
 * Cache Key Prefixes
 * Used to namespace cache keys
 */
export const CachePrefix = {
  USER: 'user',
  SESSION: 'session',
  TOKEN: 'token',
  RATE_LIMIT: 'rate_limit',
  FILE: 'file',
  RBAC: 'rbac',
  MENU: 'menu',
  ROLE: 'role',
  BRANCH: 'branch',
};

/**
 * Cache TTL Values (in seconds)
 */
export enum CacheTTL {
  VERY_SHORT = 60, // 1 minute
  SHORT = 300, // 5 minutes
  MEDIUM = 900, // 15 minutes
  LONG = 3600, // 1 hour
  VERY_LONG = 86400, // 24 hours
  WEEK = 604800, // 7 days
}

/**
 * Cache Key Generators
 * Functions to generate consistent cache keys
 */
export const CacheKeys = {
  // User cache keys
  userById: (id: number) => `${CachePrefix.USER}:id:${id}`,
  userByEmail: (email: string) => `${CachePrefix.USER}:email:${email.toLowerCase()}`,
  userList: (optionsKey: string) => `${CachePrefix.USER}:list:${optionsKey}`,
  userActive: () => `${CachePrefix.USER}:active`,
  userEntityAllPattern: () => `${CachePrefix.USER}:*`,
  userSession: (userId: number, sessionId: string) =>
    `${CachePrefix.SESSION}:${userId}:${sessionId}`,

  // Token cache keys
  tokenBlacklist: (token: string) => `${CachePrefix.TOKEN}:blacklist:${token}`,
  refreshToken: (userId: number) => `${CachePrefix.TOKEN}:refresh:${userId}`,

  // Rate limit cache keys
  rateLimit: (key: string) => `${CachePrefix.RATE_LIMIT}:${key}`,

  // File cache keys
  fileMetadata: (id: number) => `${CachePrefix.FILE}:metadata:${id}`,

  // RBAC cache keys (per-role resolved menu permission map)
  rolePermissions: (roleName: string) => `${CachePrefix.RBAC}:role:${roleName}`,

  // Menu cache keys
  menuById: (id: number) => `${CachePrefix.MENU}:id:${id}`,
  menuByRoute: (route: string) => `${CachePrefix.MENU}:route:${route}`,
  menuList: (optionsKey: string) => `${CachePrefix.MENU}:list:${optionsKey}`,
  menuTree: (activeOnly: boolean, roleName = 'anonymous') =>
    `${CachePrefix.MENU}:tree:${activeOnly ? 'active' : 'all'}:${roleName}`,
  menuActive: () => `${CachePrefix.MENU}:active`,
  menuChildren: (parentId: number) => `${CachePrefix.MENU}:children:${parentId}`,
  menuRoot: () => `${CachePrefix.MENU}:root`,
  menuAllPattern: () => `${CachePrefix.MENU}:*`,

  // Role cache keys
  roleById: (id: number) => `${CachePrefix.ROLE}:id:${id}`,
  roleByName: (name: string) => `${CachePrefix.ROLE}:name:${name.toLowerCase()}`,
  roleList: (optionsKey: string) => `${CachePrefix.ROLE}:list:${optionsKey}`,
  roleActive: () => `${CachePrefix.ROLE}:active`,
  roleAllPattern: () => `${CachePrefix.ROLE}:*`,

  // Branch cache keys
  branchById: (id: number) => `${CachePrefix.BRANCH}:id:${id}`,
  branchByCode: (code: string) => `${CachePrefix.BRANCH}:code:${code.toUpperCase()}`,
  branchList: (optionsKey: string) => `${CachePrefix.BRANCH}:list:${optionsKey}`,
  branchTree: (activeOnly: boolean) =>
    `${CachePrefix.BRANCH}:tree:${activeOnly ? 'active' : 'all'}`,
  branchChildren: (parentId: number) => `${CachePrefix.BRANCH}:children:${parentId}`,
  branchRoot: () => `${CachePrefix.BRANCH}:root`,
  branchActive: () => `${CachePrefix.BRANCH}:active`,
  branchAllPattern: () => `${CachePrefix.BRANCH}:*`,
};
