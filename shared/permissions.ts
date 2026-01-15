export const UserRoles = {
  GUEST: 'guest',
  INDIVIDUAL: 'individual', 
  BUSINESS: 'business',
  ADMIN: 'admin',
} as const;

export type UserRole = typeof UserRoles[keyof typeof UserRoles];

export const RoleDescriptions: Record<UserRole, string> = {
  guest: 'Browse content without an account',
  individual: 'Personal account for travelers and explorers',
  business: 'Business account for listing owners and event organizers',
  admin: 'Platform administrator with full access',
};

export const Permissions = {
  VIEW_LISTINGS: 'view_listings',
  VIEW_EVENTS: 'view_events',
  VIEW_VIRTUAL_TOURS: 'view_virtual_tours',
  
  CREATE_LISTING: 'create_listing',
  EDIT_OWN_LISTING: 'edit_own_listing',
  DELETE_OWN_LISTING: 'delete_own_listing',
  
  CREATE_EVENT: 'create_event',
  EDIT_OWN_EVENT: 'edit_own_event',
  DELETE_OWN_EVENT: 'delete_own_event',
  
  FOLLOW_LISTINGS: 'follow_listings',
  RSVP_EVENTS: 'rsvp_events',
  SAVE_ITINERARIES: 'save_itineraries',
  USE_AI_PLANNER: 'use_ai_planner',
  
  VERIFY_LISTINGS: 'verify_listings',
  FEATURE_CONTENT: 'feature_content',
  MANAGE_USERS: 'manage_users',
  VIEW_ANALYTICS: 'view_analytics',
  MODERATE_CONTENT: 'moderate_content',
} as const;

export type Permission = typeof Permissions[keyof typeof Permissions];

export const RolePermissions: Record<UserRole, Permission[]> = {
  guest: [
    Permissions.VIEW_LISTINGS,
    Permissions.VIEW_EVENTS,
    Permissions.VIEW_VIRTUAL_TOURS,
  ],
  
  individual: [
    Permissions.VIEW_LISTINGS,
    Permissions.VIEW_EVENTS,
    Permissions.VIEW_VIRTUAL_TOURS,
    Permissions.FOLLOW_LISTINGS,
    Permissions.RSVP_EVENTS,
    Permissions.SAVE_ITINERARIES,
    Permissions.USE_AI_PLANNER,
  ],
  
  business: [
    Permissions.VIEW_LISTINGS,
    Permissions.VIEW_EVENTS,
    Permissions.VIEW_VIRTUAL_TOURS,
    Permissions.FOLLOW_LISTINGS,
    Permissions.RSVP_EVENTS,
    Permissions.SAVE_ITINERARIES,
    Permissions.USE_AI_PLANNER,
    Permissions.CREATE_LISTING,
    Permissions.EDIT_OWN_LISTING,
    Permissions.DELETE_OWN_LISTING,
    Permissions.CREATE_EVENT,
    Permissions.EDIT_OWN_EVENT,
    Permissions.DELETE_OWN_EVENT,
    Permissions.VIEW_ANALYTICS,
  ],
  
  admin: [
    Permissions.VIEW_LISTINGS,
    Permissions.VIEW_EVENTS,
    Permissions.VIEW_VIRTUAL_TOURS,
    Permissions.FOLLOW_LISTINGS,
    Permissions.RSVP_EVENTS,
    Permissions.SAVE_ITINERARIES,
    Permissions.USE_AI_PLANNER,
    Permissions.CREATE_LISTING,
    Permissions.EDIT_OWN_LISTING,
    Permissions.DELETE_OWN_LISTING,
    Permissions.CREATE_EVENT,
    Permissions.EDIT_OWN_EVENT,
    Permissions.DELETE_OWN_EVENT,
    Permissions.VERIFY_LISTINGS,
    Permissions.FEATURE_CONTENT,
    Permissions.MANAGE_USERS,
    Permissions.VIEW_ANALYTICS,
    Permissions.MODERATE_CONTENT,
  ],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return RolePermissions[role]?.includes(permission) ?? false;
}

export function hasAnyPermission(role: UserRole, permissions: Permission[]): boolean {
  return permissions.some(p => hasPermission(role, p));
}

export function hasAllPermissions(role: UserRole, permissions: Permission[]): boolean {
  return permissions.every(p => hasPermission(role, p));
}

export function canCreateContent(role: UserRole): boolean {
  return hasAnyPermission(role, [
    Permissions.CREATE_LISTING,
    Permissions.CREATE_EVENT,
  ]);
}

export function canModerate(role: UserRole): boolean {
  return hasAnyPermission(role, [
    Permissions.VERIFY_LISTINGS,
    Permissions.FEATURE_CONTENT,
    Permissions.MODERATE_CONTENT,
  ]);
}

export function isAuthenticatedRole(role: UserRole): boolean {
  return role !== UserRoles.GUEST;
}

export const RoleHierarchy: Record<UserRole, number> = {
  guest: 0,
  individual: 1,
  business: 2,
  admin: 3,
};

export function hasHigherOrEqualRole(userRole: UserRole, requiredRole: UserRole): boolean {
  return RoleHierarchy[userRole] >= RoleHierarchy[requiredRole];
}
