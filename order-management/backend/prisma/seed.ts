import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { catalog, imageUrlFromSeed, totalSeedProducts } from "./seed-data";

const prisma = new PrismaClient();

const seedUsers: {
  name: string;
  email: string;
  password: string;
  role: Role;
}[] = [
  {
    name: "System Admin",
    email: "admin@order.com",
    password: "admin123",
    role: "ADMIN",
  },
  {
    name: "Demo User",
    email: "user@order.com",
    password: "user123",
    role: "USER",
  },
];

async function seedCategoriesAndProducts() {
  const categoryMap = new Map<string, { id: number; subs: Map<string, number> }>();

  for (const categoryData of catalog) {
    const category = await prisma.category.upsert({
      where: { name: categoryData.name },
      update: {},
      create: { name: categoryData.name },
    });

    const subs = new Map<string, number>();

    for (const subData of categoryData.subcategories) {
      const subCategory = await prisma.subCategory.upsert({
        where: {
          name_categoryId: { name: subData.name, categoryId: category.id },
        },
        update: {},
        create: { name: subData.name, categoryId: category.id },
      });
      subs.set(subData.name, subCategory.id);
    }

    categoryMap.set(categoryData.name, { id: category.id, subs });
  }

  const firstCategory = catalog[0];
  const firstSub = firstCategory.subcategories[0];
  const defaultCatId = categoryMap.get(firstCategory.name)!.id;
  const defaultSubId = categoryMap.get(firstCategory.name)!.subs.get(firstSub.name)!;

  await prisma.$executeRaw`
    UPDATE products
    SET category_id = ${defaultCatId},
        sub_category_id = ${defaultSubId},
        image_url = 'https://picsum.photos/seed/legacy-product/400/300'
    WHERE category_id IS NULL
  `;

  let productCount = 0;

  for (const categoryData of catalog) {
    const { id: categoryId, subs } = categoryMap.get(categoryData.name)!;

    for (const subData of categoryData.subcategories) {
      const subCategoryId = subs.get(subData.name)!;

      for (const product of subData.products) {
        const imageUrl = imageUrlFromSeed(product.imageSeed);
        const existing = await prisma.product.findFirst({
          where: { name: product.name },
        });

        if (existing) {
          await prisma.product.update({
            where: { id: existing.id },
            data: {
              description: product.description,
              price: product.price,
              stock: product.stock,
              imageUrl,
              categoryId,
              subCategoryId,
            },
          });
        } else {
          await prisma.product.create({
            data: {
              name: product.name,
              description: product.description,
              price: product.price,
              stock: product.stock,
              imageUrl,
              categoryId,
              subCategoryId,
            },
          });
        }

        productCount++;
      }
    }
  }

  return productCount;
}

async function seedUsersAccounts() {
  for (const account of seedUsers) {
    const hashed = await bcrypt.hash(account.password, 10);
    const user = await prisma.user.upsert({
      where: { email: account.email },
      update: { name: account.name, role: account.role },
      create: {
        name: account.name,
        email: account.email,
        password: hashed,
        role: account.role,
      },
    });

    console.log(`Seeded ${account.role}: ${user.email} / ${account.password}`);
  }
}

async function main() {
  console.log(`Seeding ${totalSeedProducts()} demo products with categories...\n`);

  const count = await seedCategoriesAndProducts();
  console.log(`\n${count} products seeded across ${catalog.length} categories.\n`);

  await seedUsersAccounts();

  console.log("\nSeed completed.");
  console.log("  Admin: admin@order.com / admin123");
  console.log("  User:  user@order.com  / user123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
