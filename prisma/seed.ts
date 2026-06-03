// prisma/seed.ts
// Run: npx ts-node prisma/seed.ts

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // ── Admin account ──────────────────────────────────
  const passwordHash = await bcrypt.hash(
    process.env.ADMIN_SEED_PASSWORD || "changeme123!",
    12
  );

  const admin = await prisma.admin.upsert({
    where: { email: "admin@xportcs.com" },
    update: {},
    create: {
      email: "admin@xportcs.com",
      passwordHash,
    },
  });
  console.log("✅ Admin created:", admin.email);

  // ── Sample blog post ──────────────────────────────
  await prisma.blogPost.upsert({
    where: { slug: "welcome-to-creative-solution" },
    update: {},
    create: {
      title: "Welcome to Creative Solution — Your Trusted Export Partner",
      slug: "welcome-to-creative-solution",
      excerpt:
        "We are a Bangladesh-based export agency committed to honesty, quality, and reliable sourcing for global buyers.",
      body: `## Who We Are\n\nCreative Solution (xportcs) is a Bangladesh-based export agency dedicated to connecting international buyers with high-quality Bangladeshi products.\n\n## Our Commitment\n\nWe operate on three core values: **Honesty**, **Commitment**, and **Reliability**. Every shipment we handle reflects these principles.\n\n## What We Export\n\nWe are building our product portfolio and will be announcing our first product categories soon. Stay tuned.\n\n## Get in Touch\n\nReady to source from Bangladesh? [Contact us](/contact) or [submit an inquiry](/inquiry) and we will respond within 24 hours.`,
      status: "PUBLISHED",
      publishedAt: new Date(),
      tags: ["announcement", "about-us", "bangladesh-export"],
    },
  });
  console.log("✅ Sample blog post created");

  // ── Site settings ─────────────────────────────────
  const settings = [
    { key: "site_name", value: "Creative Solution" },
    { key: "site_tagline", value: "Honest. Committed. Reliable." },
    { key: "contact_email", value: "info@xportcs.com" },
    { key: "whatsapp_number", value: "+880XXXXXXXXXX" },
    { key: "address", value: "Shibganj, Rajshahi, Bangladesh" },
    { key: "linkedin_url", value: "" },
    { key: "facebook_url", value: "" },
  ];

  for (const s of settings) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }
  console.log("✅ Site settings seeded");

  console.log("🎉 Seed complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
