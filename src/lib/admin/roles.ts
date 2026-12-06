export type Role = "admin" | "sales" | "listings" | "content" | "finance";
export type Perm = "leads" | "stock" | "members" | "payments" | "content" | "staff" | "reports";

/** What each staff role may open. The owner (ADMIN_PASSWORD login) always has everything. */
export const roles: Record<Role, { label: string; perms: Perm[] }> = {
  admin: { label: "Administrator", perms: ["leads", "stock", "members", "payments", "content", "staff", "reports"] },
  sales: { label: "Sales", perms: ["leads", "stock", "members", "reports"] },
  listings: { label: "Listings", perms: ["stock"] },
  content: { label: "Content editor", perms: ["content", "stock"] },
  finance: { label: "Finance", perms: ["payments", "reports", "members"] },
};

export const allPerms = roles.admin.perms;
export const roleKeys = Object.keys(roles) as Role[];
