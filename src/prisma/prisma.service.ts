import {
  INestApplication,
  Injectable,
  Logger,
  OnModuleInit
} from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  private readonly logger = new Logger(PrismaService.name);
  private available = false;

  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
      this.available = true;
    } catch (error) {
      this.available = false;
      const message =
        error instanceof Error ? error.message : "Unknown database error";
      this.logger.warn(
        `Prisma connection unavailable. Falling back to local data store. ${message}`
      );
    }
  }

  async enableShutdownHooks(app: INestApplication): Promise<void> {
    process.on("beforeExit", async () => {
      await app.close();
    });
  }

  isAvailable(): boolean {
    return this.available;
  }
}
