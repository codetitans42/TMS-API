import { Injectable } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service";
import {
  formatEnumLabel,
  normalizeEnumValue,
  toDateValue,
  toStringArray
} from "../../common/utils/domain-format.util";
import {
  CreateBookingDto,
  ListBookingsQueryDto,
  UpdateBookingDto
} from "./bookings.dto";

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListBookingsQueryDto): Promise<unknown[]> {
    const where: any = {};
    const search = query.search?.trim();

    if (query.status?.trim()) {
      where.status = query.status.trim();
    }

    if (search) {
      where.OR = [
        {
          guestName: {
            contains: search,
            mode: "insensitive"
          }
        },
        {
          email: {
            contains: search,
            mode: "insensitive"
          }
        },
        {
          phone: {
            contains: search,
            mode: "insensitive"
          }
        },
        {
          destination: {
            contains: search,
            mode: "insensitive"
          }
        },
        {
          location: {
            contains: search,
            mode: "insensitive"
          }
        }
      ];
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 50;

    const bookings = await this.prisma.booking.findMany({
      where,
      include: {
        package: {
          select: {
            title: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      },
      skip: (page - 1) * limit,
      take: limit
    });

    return bookings.map((booking) => this.mapBooking(booking));
  }

  async get(id: number): Promise<unknown> {
    const booking = await this.prisma.booking.findUniqueOrThrow({
      where: {
        id
      },
      include: {
        package: {
          select: {
            title: true
          }
        }
      }
    });

    return this.mapBooking(booking);
  }

  async create(dto: CreateBookingDto): Promise<unknown> {
    const created = await this.prisma.booking.create({
      data: this.toPersistence(dto, "create"),
      include: {
        package: {
          select: {
            title: true
          }
        }
      }
    });

    return this.mapBooking(created);
  }

  async update(id: number, dto: UpdateBookingDto): Promise<unknown> {
    const updated = await this.prisma.booking.update({
      where: {
        id
      },
      data: this.toPersistence(dto, "update"),
      include: {
        package: {
          select: {
            title: true
          }
        }
      }
    });

    return this.mapBooking(updated);
  }

  async remove(id: number): Promise<void> {
    await this.prisma.booking.delete({
      where: {
        id
      }
    });
  }

  private toPersistence(
    dto: CreateBookingDto | UpdateBookingDto,
    mode: "create" | "update"
  ): any {
    const startDate = toDateValue(dto.startDate);
    const normalizedStartDate = startDate ?? (mode === "create" ? new Date() : undefined);
    const endDate = toDateValue(dto.endDate) ?? normalizedStartDate;

    return {
      slNo: dto.slNo ?? (mode === "create" ? `BKG-${Date.now()}` : undefined),
      guestName: dto.guestName,
      phone: dto.phone,
      email: dto.email ?? (mode === "create" ? "" : undefined),
      location: dto.location ?? (mode === "create" ? dto.destination : undefined),
      destination: dto.destination,
      members: dto.members,
      nationality:
        normalizeEnumValue(dto.nationality) ??
        (mode === "create" ? "INDIAN" : undefined),
      idTypes: dto.idTypes ?? (mode === "create" ? [] : undefined),
      country: dto.country ?? (mode === "create" ? "India" : undefined),
      startDate: normalizedStartDate,
      endDate,
      budget: dto.budget ?? (mode === "create" ? "" : undefined),
      paymentMode: dto.paymentMode ?? (mode === "create" ? "" : undefined),
      status: dto.status ?? (mode === "create" ? "Active" : undefined),
      leadId: dto.leadId,
      packageId: dto.packageId
    };
  }

  private mapBooking(item: {
    id: number;
    slNo: string;
    guestName: string;
    phone: string;
    email: string;
    location: string;
    destination: string;
    members: number;
    nationality: string;
    idTypes: unknown;
    country: string;
    startDate: Date;
    endDate: Date;
    budget: string;
    paymentMode: string;
    status: string;
    leadId: number | null;
    packageId: number | null;
    createdAt: Date;
    updatedAt: Date;
    package: {
      title: string;
    } | null;
  }): Record<string, unknown> {
    return {
      ...item,
      nationality: formatEnumLabel(item.nationality),
      idTypes: toStringArray(item.idTypes),
      packageTitle: item.package?.title
    };
  }
}
