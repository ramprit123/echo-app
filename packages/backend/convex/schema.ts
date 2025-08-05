import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Users table
  users: defineTable({
    email: v.string(),
    name: v.string(),
    avatar: v.optional(v.string()),
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_created_at", ["createdAt"]),

  // Roles table
  roles: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    permissions: v.array(v.string()), // Array of permission strings
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_name", ["name"])
    .index("by_created_at", ["createdAt"]),

  // Junction table for many-to-many relationship between users and roles
  userRoles: defineTable({
    userId: v.id("users"),
    roleId: v.id("roles"),
    assignedAt: v.number(),
    assignedBy: v.optional(v.id("users")), // Who assigned this role
    expiresAt: v.optional(v.number()), // Optional expiration date
  })
    .index("by_user", ["userId"])
    .index("by_role", ["roleId"])
    .index("by_user_and_role", ["userId", "roleId"])
    .index("by_expires_at", ["expiresAt"]),
});
