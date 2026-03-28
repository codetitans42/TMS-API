import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";

import { loadEnv } from "./config/env";
import { RequestCaseNormalizerMiddleware } from "./common/middleware/request-case-normalizer.middleware";
import { LocalDataModule } from "./local-data/local-data.module";
import { PrismaModule } from "./prisma/prisma.module";
import { HealthModule } from "./health/health.module";
import { PackagesModule } from "./modules/packages/packages.module";
import { LeadsModule } from "./modules/leads/leads.module";
import { BookingsModule } from "./modules/bookings/bookings.module";
import { ItinerariesModule } from "./modules/itineraries/itineraries.module";
import { DashboardModule } from "./modules/dashboard/dashboard.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: () => loadEnv()
    }),
    LocalDataModule,
    PrismaModule,
    HealthModule,
    DashboardModule,
    PackagesModule,
    LeadsModule,
    BookingsModule,
    ItinerariesModule
  ]
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestCaseNormalizerMiddleware).forRoutes("*");
  }
}
