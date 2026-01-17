
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const promo = await prisma.promotion.findUnique({
        where: { id: 'promo_b1g1_tea' }
    });
    console.log('Current Promotion Config:', JSON.stringify(promo, null, 2));
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
