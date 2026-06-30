"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
function img(seed) {
    return `https://picsum.photos/seed/${seed}/400/300`;
}
const menu = [
    {
        name: "Starters",
        sortOrder: 1,
        items: [
            { name: "Bruschetta Trio", description: "Tomato, olive tapenade & ricotta on toasted ciabatta", price: 9.99, featured: true, seed: "bruschetta" },
            { name: "Crispy Calamari", description: "Lemon aioli & marinara", price: 12.5, featured: false, seed: "calamari" },
            { name: "Soup of the Day", description: "Chef's seasonal selection", price: 7.99, featured: false, seed: "soup" },
            { name: "Caprese Salad", description: "Fresh mozzarella, basil & balsamic glaze", price: 10.99, featured: true, seed: "caprese" },
        ],
    },
    {
        name: "Mains",
        sortOrder: 2,
        items: [
            { name: "Grilled Salmon", description: "Asparagus, lemon butter & wild rice", price: 24.99, featured: true, seed: "salmon" },
            { name: "Ribeye Steak", description: "12oz USDA choice, garlic mashed potatoes", price: 32.99, featured: true, seed: "ribeye" },
            { name: "Chicken Parmesan", description: "House marinara, spaghetti", price: 18.99, featured: false, seed: "chicken-parm" },
            { name: "Vegetable Risotto", description: "Seasonal vegetables & parmesan", price: 16.99, featured: false, seed: "risotto" },
            { name: "Fish & Chips", description: "Beer-battered cod, tartar sauce", price: 17.5, featured: false, seed: "fish-chips" },
        ],
    },
    {
        name: "Pizza",
        sortOrder: 3,
        items: [
            { name: "Margherita", description: "San Marzano tomato, fresh mozzarella, basil", price: 14.99, featured: true, seed: "margherita" },
            { name: "Pepperoni Classic", description: "Double pepperoni & mozzarella", price: 16.99, featured: false, seed: "pepperoni" },
            { name: "Truffle Mushroom", description: "Wild mushrooms, truffle oil, fontina", price: 18.99, featured: true, seed: "truffle-pizza" },
        ],
    },
    {
        name: "Desserts",
        sortOrder: 4,
        items: [
            { name: "Tiramisu", description: "Espresso-soaked ladyfingers & mascarpone", price: 8.99, featured: true, seed: "tiramisu" },
            { name: "Chocolate Lava Cake", description: "Vanilla bean ice cream", price: 9.5, featured: false, seed: "lava-cake" },
            { name: "Cheesecake", description: "New York style, berry compote", price: 8.5, featured: false, seed: "cheesecake" },
        ],
    },
    {
        name: "Drinks",
        sortOrder: 5,
        items: [
            { name: "Fresh Lemonade", description: "House-made, mint optional", price: 4.99, featured: false, seed: "lemonade" },
            { name: "Espresso", description: "Double shot", price: 3.5, featured: false, seed: "espresso" },
            { name: "Craft Iced Tea", description: "Peach or raspberry", price: 3.99, featured: false, seed: "iced-tea" },
        ],
    },
];
const discounts = [
    { code: "WELCOME10", description: "10% off your first order", type: "PERCENTAGE", value: 10, minOrder: 15 },
    { code: "SAVE5", description: "$5 off orders over $30", type: "FIXED", value: 5, minOrder: 30 },
    { code: "WEEKEND20", description: "20% off weekend orders", type: "PERCENTAGE", value: 20, minOrder: 25 },
];
const users = [
    { name: "Restaurant Admin", email: "admin@restaurant.com", password: "admin123", role: "ADMIN", phone: "555-0100" },
    { name: "Demo Guest", email: "guest@restaurant.com", password: "guest123", role: "USER", phone: "555-0101" },
];
async function main() {
    for (const u of users) {
        await prisma.user.upsert({
            where: { email: u.email },
            update: {},
            create: {
                name: u.name,
                email: u.email,
                password: await bcryptjs_1.default.hash(u.password, 10),
                role: u.role,
                phone: u.phone ?? null,
            },
        });
    }
    for (const cat of menu) {
        const category = await prisma.category.upsert({
            where: { name: cat.name },
            update: { sortOrder: cat.sortOrder },
            create: { name: cat.name, sortOrder: cat.sortOrder },
        });
        for (const item of cat.items) {
            const existing = await prisma.product.findFirst({
                where: { name: item.name, categoryId: category.id },
            });
            if (existing) {
                await prisma.product.update({
                    where: { id: existing.id },
                    data: {
                        description: item.description,
                        price: item.price,
                        imageUrl: img(item.seed),
                        isFeatured: item.featured,
                        isAvailable: true,
                    },
                });
            }
            else {
                await prisma.product.create({
                    data: {
                        name: item.name,
                        description: item.description,
                        price: item.price,
                        imageUrl: img(item.seed),
                        categoryId: category.id,
                        isFeatured: item.featured,
                        isAvailable: true,
                    },
                });
            }
        }
    }
    for (const d of discounts) {
        await prisma.discount.upsert({
            where: { code: d.code },
            update: {
                description: d.description,
                type: d.type,
                value: d.value,
                minOrder: d.minOrder,
                isActive: true,
            },
            create: {
                code: d.code,
                description: d.description,
                type: d.type,
                value: d.value,
                minOrder: d.minOrder,
                isActive: true,
            },
        });
    }
    console.log("Seed complete:");
    console.log("  Admin: admin@restaurant.com / admin123");
    console.log("  User:  guest@restaurant.com / guest123");
    console.log(`  ${menu.reduce((n, c) => n + c.items.length, 0)} menu items, ${discounts.length} discount codes`);
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(() => prisma.$disconnect());
