import { Controller, Get } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Controller("health")
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check(): Promise<Record<string, string>> {
    const prismaAvailable =
      typeof (this.prisma as PrismaService & { isAvailable?: () => boolean })
        .isAvailable === "function"
        ? this.prisma.isAvailable()
        : true;

    if (prismaAvailable) {
      await this.prisma.$queryRaw`SELECT 1`;
    }

    return {
      status: "ok",
      database: prismaAvailable ? "up" : "local-fallback"
    };
  }
}
