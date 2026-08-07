export const PERMISSIONS = [
  { code: "files.read", description: "Read files" },
  { code: "files.write", description: "Upload and modify files" },
  { code: "files.delete", description: "Delete files" },
  { code: "files.share", description: "Share files" },
  { code: "folders.read", description: "Browse folders" },
  { code: "folders.write", description: "Create and modify folders" },
  { code: "folders.delete", description: "Delete folders" },
  { code: "admin.users", description: "Manage users" },
  { code: "admin.audit", description: "View audit logs" },
  { code: "admin.system", description: "System administration" },
] as const;

export const ROLES = {
  ADMIN: PERMISSIONS.map((p) => p.code),
  MANAGER: [
    "files.read",
    "files.write",
    "files.delete",
    "files.share",
    "folders.read",
    "folders.write",
    "folders.delete",
  ],
  USER: ["files.read", "files.write", "folders.read", "folders.write"],
} as const;

export const DEPARTMENTS = [
  { name: "Engineering", description: "Software and infrastructure" },
  { name: "HR", description: "Human resources" },
  { name: "Finance", description: "Finance and accounting" },
] as const;

export const DEMO_USERS = [
  { name: "System Admin", email: "admin@filemanager.local", password: "Admin@12345", role: "ADMIN", department: "Engineering" },
  { name: "Alice Manager", email: "alice.manager@filemanager.local", password: "Manager@12345", role: "MANAGER", department: "Engineering" },
  { name: "Bob Manager", email: "bob.manager@filemanager.local", password: "Manager@12345", role: "MANAGER", department: "Finance" },
  { name: "Charlie Employee", email: "charlie@filemanager.local", password: "Employee@12345", role: "USER", department: "Engineering" },
  { name: "Diana Employee", email: "diana@filemanager.local", password: "Employee@12345", role: "USER", department: "HR" },
  { name: "Eve Employee", email: "eve@filemanager.local", password: "Employee@12345", role: "USER", department: "Finance" },
  { name: "Frank Employee", email: "frank@filemanager.local", password: "Employee@12345", role: "USER", department: "Engineering" },
  { name: "Grace Employee", email: "grace@filemanager.local", password: "Employee@12345", role: "USER", department: "HR" },
] as const;

export const FOLDER_TREE = [
  { path: "/Root/Projects", name: "Projects" },
  { path: "/Root/Projects/2026", name: "2026", parent: "Projects" },
  { path: "/Root/Projects/2026/Q1", name: "Q1", parent: "2026" },
  { path: "/Root/Shared", name: "Shared" },
  { path: "/Root/Documents", name: "Documents" },
  { path: "/Root/Documents/Reports", name: "Reports", parent: "Documents" },
  { path: "/Root/Media", name: "Media" },
  { path: "/Root/Archive", name: "Archive" },
] as const;

export const FILE_EXTENSIONS = [
  "pdf", "docx", "xlsx", "pptx", "png", "jpg", "mp4", "mp3",
  "zip", "json", "xml", "csv", "txt", "md", "ts", "js",
] as const;

export const FILE_NAME_PREFIXES = [
  "Budget", "Proposal", "Meeting Notes", "Design Spec", "Invoice",
  "Contract", "Report", "Presentation", "Screenshot", "Recording",
  "Backup", "Config", "Data Export", "Analysis", "Plan",
] as const;
