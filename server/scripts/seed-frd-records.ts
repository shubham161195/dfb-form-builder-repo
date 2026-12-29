/**
 * Inserts two approved rows and sidebar links for the FRD modules.
 * Run after create-frd-modules.ts has generated the Prisma client.
 */
import { PrismaClient } from '@prisma/client';

import { modules } from './create-frd-modules';

const prisma = new PrismaClient();

function camel(snakeName: string) {
  return snakeName.replace(/_([a-z])/g, (_match, letter: string) => letter.toUpperCase());
}

function sampleValue(field: (typeof modules)[number]['fields'][number], spec: (typeof modules)[number], index: number) {
  if (field.kind === 'select') {
    const option = field.options?.[Math.min(index - 1, (field.options?.length ?? 1) - 1)];
    return option?.value ?? '';
  }
  if (field.kind === 'email') {
    return index === 1 ? `first.${spec.name}@becafe.example` : `second.${spec.name}@becafe.example`;
  }
  if (field.kind === 'tel') {
    return index === 1 ? '9876543210' : '9123456789';
  }
  if (field.kind === 'number') {
    return index === 1 ? 12 : 24;
  }
  if (field.kind === 'time') {
    return index === 1 ? '09:00' : '17:00';
  }
  const snakeName = field.id.replace(/-/g, '_');
  if (snakeName === spec.displayField) return spec.names[index - 1];
  if (field.id.endsWith('-id') || field.id.endsWith('-number')) return `${spec.idPrefix}-00${index}`;
  if (field.id.includes('date')) return index === 1 ? '2026-01-15' : '2026-06-01';
  if (field.id === 'address') return index === 1 ? '12 Linking Road, Mumbai' : '44 Park Street, Kolkata';
  if (field.id === 'city') return index === 1 ? 'Mumbai' : 'Pune';
  if (field.id === 'region') return index === 1 ? 'West' : 'South';
  if (field.id === 'period') return index === 1 ? 'December 2026' : 'November 2026';
  return `${field.label} ${index}`;
}

async function ensureMenu(name: string, route: string, parentId: number | null, sortOrder: number) {
  const existing = await prisma.menu.findFirst({
    where: { name, deletedAt: null },
  });
  if (existing) return existing;
  const now = Math.floor(Date.now() / 1000);
  return prisma.menu.create({
    data: {
      name,
      route,
      parentId,
      sortOrder,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
  });
}

async function seedRecords() {
  for (const spec of modules) {
    const delegate = (prisma as unknown as Record<string, { count: () => Promise<number>; create: (args: { data: Record<string, unknown> }) => Promise<unknown> }>)[spec.name];
    if (!delegate) {
      throw new Error(`Prisma delegate ${spec.name} is missing. Generate the client after the module build.`);
    }
    const existing = await delegate.count();
    if (existing >= 2) {
      console.log(`ROWS_EXIST ${spec.name} ${existing}`);
      continue;
    }
    const now = Math.floor(Date.now() / 1000);
    for (let index = existing + 1; index <= 2; index += 1) {
      const data: Record<string, unknown> = { createdAt: now, updatedAt: now };
      for (const field of spec.fields) {
        const snakeName = field.id.replace(/-/g, '_');
        data[camel(snakeName)] = sampleValue(field, spec, index);
      }
      await delegate.create({ data });
    }
    console.log(`ROWS_CREATED ${spec.name}`);
  }
}

async function seedMenus() {
  const adminPanel = await prisma.menu.findFirst({
    where: { name: 'Admin Panel', deletedAt: null },
  });
  const parentId = adminPanel?.id ?? null;
  const headOffice = await ensureMenu('Head Office', '/admin/dashboard', parentId, 20);
  const backOffice = await ensureMenu('Back Office', '/admin/dashboard', parentId, 21);
  let sortOrder = 1;
  for (const spec of modules) {
    const parent = spec.group === 'Head Office' ? headOffice.id : backOffice.id;
    await ensureMenu(spec.menuName, spec.moduleUrl, parent, sortOrder);
    sortOrder += 1;
  }
  console.log('MENUS_READY');
}

async function main() {
  await seedRecords();
  await seedMenus();
  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error(error instanceof Error ? error.stack || error.message : error);
  await prisma.$disconnect();
  process.exit(1);
});
