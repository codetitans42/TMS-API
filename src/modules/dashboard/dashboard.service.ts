import { Injectable } from "@nestjs/common";

import { LocalDataService } from "../../local-data/local-data.service";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly localData: LocalDataService
  ) {}

  async summary(): Promise<Record<string, number>> {
    if (!this.prisma.isAvailable()) {
      return this.summaryFromLocalData();
    }

    const [totalLeads, activePackages, totalBookings, draftItineraries] =
      await this.prisma.$transaction([
        this.prisma.lead.count(),
        this.prisma.package.count({
          where: {
            status: "ACTIVE"
          }
        }),
        this.prisma.booking.count(),
        this.prisma.itinerary.count({
          where: {
            status: "DRAFT"
          }
        })
      ]);

    return {
      totalLeads,
      activePackages,
      totalBookings,
      draftItineraries
    };
  }

  private async summaryFromLocalData(): Promise<Record<string, number>> {
    const state = await this.localData.read();

    return {
      totalLeads: state.leads.length,
      activePackages: state.packages.filter((item) => item.status === "ACTIVE").length,
      totalBookings: state.bookings.length,
      draftItineraries: state.itineraries.filter((item) => item.status === "DRAFT").length
    };
  }
}
