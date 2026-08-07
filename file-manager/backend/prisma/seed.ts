import { createHash, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import {
  DEMO_USERS,
  DEPARTMENTS,
  FILE_EXTENSIONS,
  FILE_NAME_PREFIXES,
  FOLDER_TREE,
  PERMISSIONS,
  ROLES,
} from "./seed-data.js";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding enterprise file manager...");

  for (const perm of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: { description: perm.description },
      create: perm,
    });
  }

  const allPermissions = await prisma.permission.findMany();
  const permMap = Object.fromEntries(allPermissions.map((p) => [p.code, p.id]));

  for (const [roleName, codes] of Object.entries(ROLES)) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: { description: `${roleName} role` },
      create: { name: roleName, description: `${roleName} role` },
    });

    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    for (const code of codes) {
      await prisma.rolePermission.create({
        data: { roleId: role.id, permissionId: permMap[code] },
      });
    }
  }

  const roles = await prisma.role.findMany();
  const roleMap = Object.fromEntries(roles.map((r) => [r.name, r.id]));

  for (const dept of DEPARTMENTS) {
    await prisma.department.upsert({
      where: { name: dept.name },
      update: { description: dept.description },
      create: dept,
    });
  }

  const departments = await prisma.department.findMany();
  const deptMap = Object.fromEntries(departments.map((d) => [d.name, d.id]));

  const userMap: Record<string, string> = {};

  for (const u of DEMO_USERS) {
    const passwordHash = await bcrypt.hash(u.password, 12);
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        passwordHash,
        roleId: roleMap[u.role],
        departmentId: deptMap[u.department],
        status: "ACTIVE",
      },
      create: {
        name: u.name,
        email: u.email,
        passwordHash,
        roleId: roleMap[u.role],
        departmentId: deptMap[u.department],
        status: "ACTIVE",
      },
    });
    userMap[u.email] = user.id;
  }

  const adminId = userMap["admin@filemanager.local"];

  const folderIdMap: Record<string, string> = {};

  const root = await prisma.folder.upsert({
    where: { id: "00000000-0000-4000-8000-000000000001" },
    update: {},
    create: {
      id: "00000000-0000-4000-8000-000000000001",
      name: "Root",
      parentId: null,
      ownerId: adminId,
      path: "/Root",
    },
  });
  folderIdMap["Root"] = root.id;

  for (const item of FOLDER_TREE) {
    const parentName = "parent" in item ? item.parent : "Root";
    const parentId = folderIdMap[parentName];
    const existing = await prisma.folder.findFirst({
      where: { name: item.name, parentId, ownerId: adminId, deletedAt: null },
    });

    const folder =
      existing ??
      (await prisma.folder.create({
        data: {
          name: item.name,
          parentId,
          ownerId: adminId,
          path: item.path,
        },
      }));
    folderIdMap[item.name] = folder.id;
  }

  for (const u of DEMO_USERS) {
    const userId = userMap[u.email];
    const personalName = `Personal-${u.name.split(" ")[0]}`;
    const existing = await prisma.folder.findFirst({
      where: { name: personalName, ownerId: userId, parentId: root.id, deletedAt: null },
    });
    if (!existing) {
      const folder = await prisma.folder.create({
        data: {
          name: personalName,
          parentId: root.id,
          ownerId: userId,
          path: `/Root/${personalName}`,
        },
      });
      folderIdMap[personalName] = folder.id;
    }
  }

  const targetFolders = [
    folderIdMap["Projects"] ?? root.id,
    folderIdMap["2026"] ?? root.id,
    folderIdMap["Shared"] ?? root.id,
    folderIdMap["Documents"] ?? root.id,
    folderIdMap["Media"] ?? root.id,
  ];

  let totalStorage = BigInt(0);
  const fileCount = 100;

  for (let i = 0; i < fileCount; i++) {
    const ext = FILE_EXTENSIONS[i % FILE_EXTENSIONS.length];
    const prefix = FILE_NAME_PREFIXES[i % FILE_NAME_PREFIXES.length];
    const name = `${prefix}-${String(i + 1).padStart(3, "0")}.${ext}`;
    const folderId = targetFolders[i % targetFolders.length];
    const ownerEmail = DEMO_USERS[i % DEMO_USERS.length].email;
    const ownerId = userMap[ownerEmail];
    const content = `Demo file content for ${name} - seed ${i}`;
    const buffer = Buffer.from(content);
    const sha256 = createHash("sha256").update(buffer).digest("hex");
    const storageKey = `blobs/seed-${randomUUID()}`;
    const sizeBytes = BigInt(buffer.length);

    const existing = await prisma.file.findFirst({
      where: { name, folderId, deletedAt: null },
    });
    if (existing) continue;

    const file = await prisma.file.create({
      data: {
        name,
        folderId,
        ownerId,
        storageKey,
        mimeType: getMimeType(ext),
        extension: ext,
        sizeBytes,
        sha256,
        createdById: ownerId,
        modifiedById: ownerId,
      },
    });

    await prisma.fileVersion.create({
      data: {
        fileId: file.id,
        versionNumber: 1,
        storageKey,
        sizeBytes,
        sha256,
        createdById: ownerId,
        comment: "Seed version",
      },
    });

    totalStorage += sizeBytes;
  }

  const sampleFile = await prisma.file.findFirst({ where: { deletedAt: null } });
  if (sampleFile) {
    await prisma.file.update({
      where: { id: sampleFile.id },
      data: { deletedAt: new Date(), deletedById: adminId },
    });
  }

  const sampleFolder = await prisma.folder.findFirst({
    where: { name: "Archive", deletedAt: null },
  });
  if (sampleFolder) {
    await prisma.folder.update({
      where: { id: sampleFolder.id },
      data: { deletedAt: new Date(), deletedById: adminId },
    });
  }

  await prisma.auditLog.createMany({
    data: [
      {
        userId: adminId,
        action: "LOGIN",
        resourceType: "USER",
        resourceId: adminId,
        ipAddress: "127.0.0.1",
        userAgent: "Seed Script",
      },
      {
        userId: adminId,
        action: "UPLOAD",
        resourceType: "FILE",
        resourceId: sampleFile?.id,
        newValue: { seeded: true, count: fileCount },
      },
      {
        userId: adminId,
        action: "DELETE",
        resourceType: "FOLDER",
        resourceId: sampleFolder?.id,
        newValue: { reason: "Demo recycle bin entry" },
      },
      {
        action: "LOGIN_FAILED",
        resourceType: "USER",
        ipAddress: "192.168.1.100",
        userAgent: "Seed Script",
      },
    ],
  });

  for (const u of DEMO_USERS) {
    const userId = userMap[u.email];
    const used = await prisma.file.aggregate({
      where: { ownerId: userId, deletedAt: null },
      _sum: { sizeBytes: true },
    });
    await prisma.user.update({
      where: { id: userId },
      data: { storageUsedBytes: used._sum.sizeBytes ?? BigInt(0) },
    });
  }

  console.log(`Seed complete: ${DEMO_USERS.length} users, ${fileCount} files, ${FOLDER_TREE.length + 1} folders`);
  console.log("Demo login: admin@filemanager.local / Admin@12345");
}

function getMimeType(ext: string): string {
  const map: Record<string, string> = {
    pdf: "application/pdf",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    png: "image/png",
    jpg: "image/jpeg",
    mp4: "video/mp4",
    mp3: "audio/mpeg",
    zip: "application/zip",
    json: "application/json",
    xml: "application/xml",
    csv: "text/csv",
    txt: "text/plain",
    md: "text/markdown",
    ts: "text/typescript",
    js: "text/javascript",
  };
  return map[ext] ?? "application/octet-stream";
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
