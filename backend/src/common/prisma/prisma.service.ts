import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { seedDatabase } from './seed-data';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
    await this.autoSeedIfNeeded();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async autoSeedIfNeeded() {
    try {
      const userCount = await this.user.count();
      if (userCount === 0) {
        console.log('🌱 [AutoSeed] Empty database detected. Seeding default demo accounts and schools...');
        await seedDatabase(this);
        console.log('✅ [AutoSeed] Database successfully seeded with default accounts!');
      }
    } catch (err: any) {
      console.warn('⚠️ [AutoSeed] Auto-seed check skipped or encountered error:', err.message || err);
    }
  }
}
