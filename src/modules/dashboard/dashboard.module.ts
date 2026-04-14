import { Module } from "@nestjs/common";

import { LocalDataModule } from "../../local-data/local-data.module";
import { PrismaModule } from "../../prisma/prisma.module";
import { DashboardController } from "./dashboard.controller";
import { DashboardService } from "./dashboard.service";

@Module({
  imports: [PrismaModule, LocalDataModule],
  controllers: [DashboardController],
  providers: [DashboardService]
})
export class DashboardModule {}
