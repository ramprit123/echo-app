import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Id } from "./_generated/dataModel";

// ===== USER FUNCTIONS =====

// Create a new user
export const createUser = mutation({
  args: {
    email: v.string(),
    name: v.string(),
    avatar: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    
    const userId = await ctx.db.insert("users", {
      email: args.email,
      name: args.name,
      avatar: args.avatar,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    return userId;
  },
});

// Get user by ID
export const getUser = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.userId);
  },
});

// Get user by email
export const getUserByEmail = query({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();
    
    return user;
  },
});

// Get all users
export const getUsers = query({
  args: {
    limit: v.optional(v.number()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    let usersQuery = ctx.db.query("users");
    
    if (args.isActive !== undefined) {
      usersQuery = usersQuery.filter((q) => q.eq(q.field("isActive"), args.isActive));
    }
    
    const users = await usersQuery
      .order("desc")
      .take(args.limit || 50);
    
    return users;
  },
});

// Update user
export const updateUser = mutation({
  args: {
    userId: v.id("users"),
    name: v.optional(v.string()),
    avatar: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const { userId, ...updates } = args;
    
    await ctx.db.patch(userId, {
      ...updates,
      updatedAt: Date.now(),
    });
  },
});

// Delete user
export const deleteUser = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    // First, remove all role assignments for this user
    const userRoles = await ctx.db
      .query("userRoles")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
    
    for (const userRole of userRoles) {
      await ctx.db.delete(userRole._id);
    }
    
    // Then delete the user
    await ctx.db.delete(args.userId);
  },
});

// ===== ROLE FUNCTIONS =====

// Create a new role
export const createRole = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    permissions: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    
    const roleId = await ctx.db.insert("roles", {
      name: args.name,
      description: args.description,
      permissions: args.permissions,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    return roleId;
  },
});

// Get role by ID
export const getRole = query({
  args: { roleId: v.id("roles") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.roleId);
  },
});

// Get role by name
export const getRoleByName = query({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const role = await ctx.db
      .query("roles")
      .withIndex("by_name", (q) => q.eq("name", args.name))
      .first();
    
    return role;
  },
});

// Get all roles
export const getRoles = query({
  args: {
    limit: v.optional(v.number()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    let rolesQuery = ctx.db.query("roles");
    
    if (args.isActive !== undefined) {
      rolesQuery = rolesQuery.filter((q) => q.eq(q.field("isActive"), args.isActive));
    }
    
    const roles = await rolesQuery
      .order("desc")
      .take(args.limit || 50);
    
    return roles;
  },
});

// Update role
export const updateRole = mutation({
  args: {
    roleId: v.id("roles"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    permissions: v.optional(v.array(v.string())),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const { roleId, ...updates } = args;
    
    await ctx.db.patch(roleId, {
      ...updates,
      updatedAt: Date.now(),
    });
  },
});

// Delete role
export const deleteRole = mutation({
  args: { roleId: v.id("roles") },
  handler: async (ctx, args) => {
    // First, remove all user assignments for this role
    const userRoles = await ctx.db
      .query("userRoles")
      .withIndex("by_role", (q) => q.eq("roleId", args.roleId))
      .collect();
    
    for (const userRole of userRoles) {
      await ctx.db.delete(userRole._id);
    }
    
    // Then delete the role
    await ctx.db.delete(args.roleId);
  },
});

// ===== USER-ROLE ASSIGNMENT FUNCTIONS =====

// Assign a role to a user
export const assignRoleToUser = mutation({
  args: {
    userId: v.id("users"),
    roleId: v.id("roles"),
    assignedBy: v.optional(v.id("users")),
    expiresAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    // Check if assignment already exists
    const existingAssignment = await ctx.db
      .query("userRoles")
      .withIndex("by_user_and_role", (q) => 
        q.eq("userId", args.userId).eq("roleId", args.roleId)
      )
      .first();
    
    if (existingAssignment) {
      throw new Error("User already has this role assigned");
    }
    
    const userRoleId = await ctx.db.insert("userRoles", {
      userId: args.userId,
      roleId: args.roleId,
      assignedAt: Date.now(),
      assignedBy: args.assignedBy,
      expiresAt: args.expiresAt,
    });

    return userRoleId;
  },
});

// Remove a role from a user
export const removeRoleFromUser = mutation({
  args: {
    userId: v.id("users"),
    roleId: v.id("roles"),
  },
  handler: async (ctx, args) => {
    const userRole = await ctx.db
      .query("userRoles")
      .withIndex("by_user_and_role", (q) => 
        q.eq("userId", args.userId).eq("roleId", args.roleId)
      )
      .first();
    
    if (userRole) {
      await ctx.db.delete(userRole._id);
    }
  },
});

// Get all roles for a user
export const getUserRoles = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const userRoles = await ctx.db
      .query("userRoles")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
    
    // Get the actual role data for each assignment
    const roles = await Promise.all(
      userRoles.map(async (userRole) => {
        const role = await ctx.db.get(userRole.roleId);
        return {
          ...userRole,
          role,
        };
      })
    );
    
    return roles;
  },
});

// Get all users with a specific role
export const getUsersWithRole = query({
  args: { roleId: v.id("roles") },
  handler: async (ctx, args) => {
    const userRoles = await ctx.db
      .query("userRoles")
      .withIndex("by_role", (q) => q.eq("roleId", args.roleId))
      .collect();
    
    // Get the actual user data for each assignment
    const users = await Promise.all(
      userRoles.map(async (userRole) => {
        const user = await ctx.db.get(userRole.userId);
        return {
          ...userRole,
          user,
        };
      })
    );
    
    return users;
  },
});

// Check if user has a specific role
export const userHasRole = query({
  args: {
    userId: v.id("users"),
    roleName: v.string(),
  },
  handler: async (ctx, args) => {
    // First get the role by name
    const role = await ctx.db
      .query("roles")
      .withIndex("by_name", (q) => q.eq("name", args.roleName))
      .first();
    
    if (!role) {
      return false;
    }
    
    // Check if user has this role
    const userRole = await ctx.db
      .query("userRoles")
      .withIndex("by_user_and_role", (q) => 
        q.eq("userId", args.userId).eq("roleId", role._id)
      )
      .first();
    
    if (!userRole) {
      return false;
    }
    
    // Check if role assignment has expired
    if (userRole.expiresAt && userRole.expiresAt < Date.now()) {
      return false;
    }
    
    return true;
  },
});

// Check if user has any of the specified permissions
export const userHasPermission = query({
  args: {
    userId: v.id("users"),
    permissions: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    // Get all roles for the user
    const userRoles = await ctx.db
      .query("userRoles")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
    
    // Get all role data and check permissions
    for (const userRole of userRoles) {
      // Skip expired roles
      if (userRole.expiresAt && userRole.expiresAt < Date.now()) {
        continue;
      }
      
      const role = await ctx.db.get(userRole.roleId);
      if (role && role.isActive) {
        // Check if role has any of the required permissions
        for (const permission of args.permissions) {
          if (role.permissions.includes(permission)) {
            return true;
          }
        }
      }
    }
    
    return false;
  },
});

// Clean up expired role assignments
export const cleanupExpiredRoles = mutation({
  handler: async (ctx) => {
    const now = Date.now();
    const expiredRoles = await ctx.db
      .query("userRoles")
      .withIndex("by_expires_at", (q) => q.lt("expiresAt", now))
      .collect();
    
    for (const expiredRole of expiredRoles) {
      await ctx.db.delete(expiredRole._id);
    }
    
    return expiredRoles.length;
  },
});
