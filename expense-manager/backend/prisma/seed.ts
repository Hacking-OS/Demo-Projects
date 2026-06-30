import { PrismaClient, TransactionType } from "@prisma/client";

const prisma = new PrismaClient();

const defaultCategories: { name: string; type: TransactionType }[] = [
  { name: "Income", type: "CREDIT" },
  { name: "Salary", type: "CREDIT" },
  { name: "Freelance", type: "CREDIT" },
  { name: "Investment", type: "CREDIT" },
  { name: "Bills", type: "DEBIT" },
  { name: "Internet", type: "DEBIT" },
  { name: "Finance", type: "DEBIT" },
  { name: "Food", type: "DEBIT" },
  { name: "Transport", type: "DEBIT" },
  { name: "Shopping", type: "DEBIT" },
  { name: "Entertainment", type: "DEBIT" },
  { name: "Health", type: "DEBIT" },
  { name: "Rent", type: "DEBIT" },
  { name: "Utilities", type: "DEBIT" },
  { name: "Other", type: "DEBIT" },
];

async function main() {
  for (const cat of defaultCategories) {
    await prisma.category.upsert({
      where: {
        name_userId_type: { name: cat.name, userId: null, type: cat.type },
      },
      update: {},
      create: {
        name: cat.name,
        type: cat.type,
        isDefault: true,
        userId: null,
      },
    });
  }
  console.log("Default categories seeded.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
