export const roles = {
  admin: 'Admin',
  manager: 'Inventory Manager',
  staff: 'Staff',
};

export const canManageInventory = (role) => [roles.admin, roles.manager].includes(role);

export const canViewAdminReports = (role) => role === roles.admin;
