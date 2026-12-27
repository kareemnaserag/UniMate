import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashSync } from "bcryptjs";
import { PrismaClient, RoleKey } from "../src/generated/prisma/client";

const databaseUrl = process.env.DATABASE_URL;
const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD;
const adminName = process.env.ADMIN_NAME?.trim() || "UniMate Administrator";

if (!databaseUrl) {
  throw new Error("DATABASE_URL must be set before seeding.");
}

if (!adminEmail || !adminPassword || adminPassword.length < 16 || adminPassword.length > 128) {
  throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD between 16 and 128 characters before seeding.");
}
const finalAdminEmail = adminEmail;
const finalAdminPassword = adminPassword;

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

const firstSemesterSubjects = [
  { slug: "communication-skills", name: "Communication Skills", position: 1 },
  { slug: "electronics", name: "Electronics", position: 2 },
  { slug: "english", name: "English", position: 3 },
  { slug: "fundamentals", name: "Fundamentals", position: 4 },
  { slug: "human-rights", name: "Human Rights", position: 5 },
  { slug: "math-1", name: "Math 1", position: 6 },
  { slug: "scientific-thinking", name: "Scientific Thinking", position: 7 },
  { slug: "math-0", name: "Math 0", position: 8 },
];

async function seed() {
  try {
    await prisma.role.upsert({
      where: { key: RoleKey.STUDENT },
      create: { key: RoleKey.STUDENT },
      update: {},
    });
    await prisma.role.upsert({
      where: { key: RoleKey.CONTENT_EDITOR },
      create: { key: RoleKey.CONTENT_EDITOR },
      update: {},
    });
    const adminRole = await prisma.role.upsert({
      where: { key: RoleKey.ADMIN },
      create: { key: RoleKey.ADMIN },
      update: {},
    });
    const superAdminRole = await prisma.role.upsert({
      where: { key: RoleKey.SUPER_ADMIN },
      create: { key: RoleKey.SUPER_ADMIN },
      update: {},
    });

    const semesterOne = await prisma.semester.upsert({
      where: { code: "S1" },
      create: { code: "S1", name: "Semester 1", year: 1, isConfigured: true },
      update: { name: "Semester 1", year: 1, isConfigured: true },
    });
    await prisma.semester.upsert({
      where: { code: "S2" },
      create: { code: "S2", name: "Semester 2", year: 1, isConfigured: false },
      update: { name: "Semester 2", year: 1, isConfigured: false },
    });

    const achievements = [
      { code: "FIRST_LECTURE", title: "أول محاضرة مكتملة", description: "أكملت محاضرة منشورة لأول مرة.", xpReward: 50 },
      { code: "FIRST_QUIZ", title: "أول اختبار ممارس", description: "أكملت محاولتك التدريبية الأولى.", xpReward: 50 },
      { code: "FIRST_POST", title: "مشاركة أكاديمية أولى", description: "أنشأت منشورًا أو سؤالًا أكاديميًا.", xpReward: 20 },
      { code: "RESOURCE_FAVORITE", title: "جامع الموارد", description: "حفظت مصدرًا تعليميًا.", xpReward: 10 },
    ];
    for (const achievement of achievements) {
      await prisma.achievement.upsert({
        where: { code: achievement.code },
        create: achievement,
        update: { title: achievement.title, description: achievement.description, xpReward: achievement.xpReward },
      });
    }

    for (const subject of firstSemesterSubjects) {
      await prisma.subject.upsert({
        where: { slug: subject.slug },
        create: { ...subject, semesterId: semesterOne.id, status: "PUBLISHED", academicYear: 1 },
        update: { name: subject.name, position: subject.position, semesterId: semesterOne.id, status: "PUBLISHED", academicYear: 1 },
      });
    }

    const passwordHash = hashSync(finalAdminPassword, 12);
    const admin = await prisma.user.upsert({
      where: { email: finalAdminEmail },
      create: {
        email: finalAdminEmail,
        name: adminName,
        passwordHash,
        status: "ACTIVE",
        roles: {
          create: [
            { roleId: superAdminRole.id },
            { roleId: adminRole.id },
          ],
        },
      },
      update: {
        status: "ACTIVE",
        passwordHash,
        name: adminName,
      },
      select: { id: true },
    });
    const adminId = admin?.id ?? (await prisma.user.findUnique({
      where: { email: finalAdminEmail },
      select: { id: true },
    }))?.id;
    if (!adminId) throw new Error("Failed to resolve the configured administrator account.");

    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: adminId, roleId: adminRole.id } },
      create: { userId: adminId, roleId: adminRole.id },
      update: {},
    });
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: adminId, roleId: superAdminRole.id } },
      create: { userId: adminId, roleId: superAdminRole.id },
      update: {},
    });
    console.info("Seeded roles, semesters, the confirmed Semester 1 subjects, and the configured admin account.");
  } finally {
    await prisma.$disconnect();
  }
}

void seed();
