import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const owner = await prisma.user.upsert({
    where: { email: "owner@shop.com" },
    update: {},
    create: {
      name: "Ali Khan",
      email: "owner@shop.com",
      password: await bcrypt.hash("shop123", 10),
      shopName: "Khan General Store",
    },
  });

  const customersData = [
    {
      name: "Fatima Ahmed",
      phone: "555-1001",
      email: "fatima@email.com",
      address: "12 Oak Street",
      purchases: [
        { description: "Rice 25kg, cooking oil, sugar", total: 85.5, paid: 85.5, daysAgo: 14 },
        { description: "Tea, biscuits, soap", total: 42.0, paid: 20.0, daysAgo: 3, dueInDays: 7 },
      ],
      notes: ["Prefers morning deliveries.", "Pays reliably on the 15th."],
    },
    {
      name: "Hassan Malik",
      phone: "555-1002",
      email: null,
      address: "45 Market Road",
      purchases: [
        { description: "Wholesale spices & lentils", total: 210.0, paid: 150.0, daysAgo: 20, dueInDays: -5 },
        { description: "Cleaning supplies", total: 38.75, paid: 38.75, daysAgo: 8 },
      ],
      notes: ["Bulk buyer — offer 5% on orders over $200."],
    },
    {
      name: "Sara Iqbal",
      phone: "555-1003",
      email: "sara.i@email.com",
      address: "8 Garden Lane",
      purchases: [
        { description: "Snacks, drinks, chips", total: 56.25, paid: 0, daysAgo: 2, dueInDays: 14 },
      ],
      notes: ["New customer — referred by Fatima."],
    },
    {
      name: "Omar Siddiqui",
      phone: "555-1004",
      email: null,
      address: "22 Bridge Ave",
      purchases: [
        { description: "Monthly grocery pack", total: 125.0, paid: 125.0, daysAgo: 30 },
        { description: "Diapers, baby food", total: 67.5, paid: 67.5, daysAgo: 10 },
      ],
      notes: [],
    },
    {
      name: "Ayesha Noor",
      phone: "555-1005",
      email: "ayesha@email.com",
      address: "3 Pine Court",
      purchases: [
        { description: "Flour, yeast, baking items", total: 48.0, paid: 25.0, daysAgo: 6, dueInDays: 3 },
      ],
      notes: ["Runs home bakery — ask about bulk flour pricing."],
    },
  ];

  for (const c of customersData) {
    let customer = await prisma.customer.findFirst({
      where: { phone: c.phone },
    });

    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          name: c.name,
          phone: c.phone,
          email: c.email,
          address: c.address,
        },
      });
    }

    for (const note of c.notes) {
      const exists = await prisma.customerNote.findFirst({
        where: { customerId: customer.id, content: note },
      });
      if (!exists) {
        await prisma.customerNote.create({
          data: { customerId: customer.id, content: note },
        });
      }
    }

    for (const p of c.purchases) {
      const exists = await prisma.purchase.findFirst({
        where: { customerId: customer.id, description: p.description },
      });
      if (exists) continue;

      const purchaseDate = new Date();
      purchaseDate.setDate(purchaseDate.getDate() - p.daysAgo);

      let dueDate: Date | null = null;
      if (p.dueInDays != null) {
        dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + p.dueInDays);
      }

      const purchase = await prisma.purchase.create({
        data: {
          customerId: customer.id,
          description: p.description,
          totalAmount: p.total,
          paidAmount: p.paid,
          purchaseDate,
          dueDate,
        },
      });

      if (p.paid > 0) {
        await prisma.payment.create({
          data: {
            purchaseId: purchase.id,
            amount: p.paid,
            note: "Seed payment",
            paidAt: purchaseDate,
          },
        });
      }
    }
  }

  console.log("Seed complete:");
  console.log(`  Shop owner: owner@shop.com / shop123 (${owner.shopName})`);
  console.log(`  ${customersData.length} customers with purchases, dues, and notes`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
