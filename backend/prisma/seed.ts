import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const MOCK_ITEMS = [
  {
    name: 'MacBook Pro 16"',
    category: "Electronics",
    location: "Office A",
    notes: "M3 Max, 64GB RAM. Company-issued laptops for the dev team.",
    date: "2025-11-15",
    clientCompany: "TechNova Inc.",
    reference: "REF-1001",
    articlePrice: 3499,
    clientCode: "CLT-TNV",
    clientPhone: "+1 415 555 0101",
  },
  {
    name: "Standing Desk",
    category: "Furniture",
    location: "Warehouse B",
    notes: "Electric height-adjustable, white oak finish.",
    date: "2025-09-20",
    clientCompany: "GreenSpace Co.",
    reference: "REF-1002",
    articlePrice: 749,
    clientCode: "CLT-GSC",
    clientPhone: "+1 310 555 0202",
  },
  {
    name: "Wireless Mouse MX Master",
    category: "Electronics",
    location: "Office A",
    notes: "Ergonomic, USB-C charging.",
    date: "2026-01-10",
    clientCompany: "",
    reference: "REF-1003",
    articlePrice: 99,
    clientCode: "",
    clientPhone: "",
  },
  {
    name: "Office Chair Aeron",
    category: "Furniture",
    location: "Warehouse B",
    notes: "Size B, fully loaded. Remastered edition.",
    date: "2025-08-05",
    clientCompany: "GreenSpace Co.",
    reference: "REF-1004",
    articlePrice: 1395,
    clientCode: "CLT-GSC",
    clientPhone: "+1 310 555 0202",
  },
  {
    name: "Winter Jacket – Navy",
    category: "Clothing",
    location: "Storage Room 3",
    notes: "Branded company merch, sizes M–XL.",
    date: "2025-10-01",
    clientCompany: "BrandWorks Agency",
    reference: "REF-1005",
    articlePrice: 85,
    clientCode: "CLT-BWA",
    clientPhone: "+44 20 7946 0958",
  },
  {
    name: '4K Monitor 27"',
    category: "Electronics",
    location: "Office A",
    notes: "IPS panel, USB-C hub built in.",
    date: "2026-02-01",
    clientCompany: "TechNova Inc.",
    reference: "REF-1006",
    articlePrice: 599,
    clientCode: "CLT-TNV",
    clientPhone: "+1 415 555 0101",
  },
  {
    name: "Cordless Drill Set",
    category: "Tools",
    location: "Workshop",
    notes: "20V, includes 2 batteries and 30-piece bit set.",
    date: "2025-12-12",
    clientCompany: "",
    reference: "REF-1007",
    articlePrice: 189,
    clientCode: "",
    clientPhone: "",
  },
  {
    name: "Espresso Machine",
    category: "Kitchen",
    location: "Break Room",
    notes: "Semi-automatic, dual boiler. Staff favourite.",
    date: "2025-07-18",
    clientCompany: "",
    reference: "REF-1008",
    articlePrice: 1250,
    clientCode: "",
    clientPhone: "",
  },
];

async function main() {
  // The seed account's login comes from the environment, so no password is
  // published in this repository.
  const email = process.env.SEED_USER_EMAIL;
  const password = process.env.SEED_USER_PASSWORD;
  if (!email || !password) {
    throw new Error("SEED_USER_EMAIL and SEED_USER_PASSWORD must be set to seed the database");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, password: hashedPassword },
  });
  console.log(`Admin user created: ${user.email}`);

  // Check if items already exist
  const count = await prisma.item.count({ where: { userId: user.id } });
  if (count > 0) {
    console.log(`${count} items already exist, skipping seed.`);
    return;
  }

  // Seed items
  for (const item of MOCK_ITEMS) {
    await prisma.item.create({
      data: { ...item, userId: user.id },
    });
  }
  console.log(`${MOCK_ITEMS.length} items seeded.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
