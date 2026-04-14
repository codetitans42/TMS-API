import { Injectable, NotFoundException } from "@nestjs/common";

import {
  LocalBookingRecord,
  LocalDataService
} from "../../local-data/local-data.service";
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
  constructor(
    private readonly prisma: PrismaService,
    private readonly localData: LocalDataService
  ) {}

  async list(query: ListBookingsQueryDto): Promise<unknown[]> {
    if (!this.prisma.isAvailable()) {
      return this.listLocal(query);
    }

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
    if (!this.prisma.isAvailable()) {
      return this.getLocal(id);
    }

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
    if (!this.prisma.isAvailable()) {
      return this.createLocal(dto);
    }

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
    if (!this.prisma.isAvailable()) {
      return this.updateLocal(id, dto);
    }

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
    if (!this.prisma.isAvailable()) {
      await this.removeLocal(id);
      return;
    }

    await this.prisma.booking.delete({
      where: {
        id
      }
    });
  }

  private async listLocal(query: ListBookingsQueryDto): Promise<unknown[]> {
    const search = query.search?.trim().toLowerCase();
    const status = query.status?.trim();
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const state = await this.localData.read();

    return state.bookings
      .filter((item) => {
        if (status && item.status !== status) {
          return false;
        }

        if (!search) {
          return true;
        }

        return [
          item.guestName,
          item.email,
          item.phone,
          item.destination,
          item.location
        ].some((value) => value.toLowerCase().includes(search));
      })
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .slice((page - 1) * limit, page * limit)
      .map((item) => this.mapLocalBooking(item, state.packages));
  }

  private async getLocal(id: number): Promise<unknown> {
    const state = await this.localData.read();
    const booking = state.bookings.find((record) => record.id === id);

    if (!booking) {
      throw new NotFoundException("The requested record does not exist.");
    }

    return this.mapLocalBooking(booking, state.packages);
  }

  private async createLocal(dto: CreateBookingDto): Promise<unknown> {
    return this.localData.mutate((state) => {
      state.counters.bookingId += 1;
      const now = new Date().toISOString();
      const startDate = toDateValue(dto.startDate)?.toISOString() ?? now;
      const endDate = toDateValue(dto.endDate)?.toISOString() ?? startDate;

      const created: LocalBookingRecord = {
        id: state.counters.bookingId,
        slNo: dto.slNo ?? `BKG-${Date.now()}`,
        guestName: dto.guestName,
        phone: dto.phone,
        email: dto.email ?? "",
        location: dto.location ?? dto.destination,
        destination: dto.destination,
        members: dto.members,
        nationality: normalizeEnumValue(dto.nationality) ?? "INDIAN",
        idTypes: dto.idTypes ?? [],
        country: dto.country ?? "India",
        startDate,
        endDate,
        budget: dto.budget ?? "",
        paymentMode: dto.paymentMode ?? "",
        status: dto.status ?? "Active",
        leadId: dto.leadId ?? null,
        packageId: dto.packageId ?? null,
        createdAt: now,
        updatedAt: now
      };

      state.bookings.push(created);
      return this.mapLocalBooking(created, state.packages);
    });
  }

  private async updateLocal(
    id: number,
    dto: UpdateBookingDto
  ): Promise<unknown> {
    return this.localData.mutate((state) => {
      const item = state.bookings.find((record) => record.id === id);

      if (!item) {
        throw new NotFoundException("The requested record does not exist.");
      }

      if (dto.slNo !== undefined) item.slNo = dto.slNo;
      if (dto.guestName !== undefined) item.guestName = dto.guestName;
      if (dto.phone !== undefined) item.phone = dto.phone;
      if (dto.email !== undefined) item.email = dto.email ?? "";
      if (dto.location !== undefined) item.location = dto.location ?? "";
      if (dto.destination !== undefined) item.destination = dto.destination;
      if (dto.members !== undefined) item.members = dto.members;
      if (dto.nationality !== undefined) {
        item.nationality = normalizeEnumValue(dto.nationality) ?? item.nationality;
      }
      if (dto.idTypes !== undefined) item.idTypes = dto.idTypes ?? [];
      if (dto.country !== undefined) item.country = dto.country ?? "";
      if (dto.startDate !== undefined) {
        item.startDate = toDateValue(dto.startDate)?.toISOString() ?? item.startDate;
      }
      if (dto.endDate !== undefined) {
        item.endDate = toDateValue(dto.endDate)?.toISOString() ?? item.endDate;
      }
      if (dto.budget !== undefined) item.budget = dto.budget ?? "";
      if (dto.paymentMode !== undefined) item.paymentMode = dto.paymentMode ?? "";
      if (dto.status !== undefined) item.status = dto.status ?? "";
      if (dto.leadId !== undefined) item.leadId = dto.leadId ?? null;
      if (dto.packageId !== undefined) item.packageId = dto.packageId ?? null;

      item.updatedAt = new Date().toISOString();
      return this.mapLocalBooking(item, state.packages);
    });
  }

  private async removeLocal(id: number): Promise<void> {
    await this.localData.mutate((state) => {
      const index = state.bookings.findIndex((record) => record.id === id);

      if (index === -1) {
        throw new NotFoundException("The requested record does not exist.");
      }

      state.bookings.splice(index, 1);
    });
  }

  private mapLocalBooking(
    item: LocalBookingRecord,
    packages: { id: number; title: string }[]
  ): Record<string, unknown> {
    const relatedPackage = packages.find((record) => record.id === item.packageId);

    return {
      ...item,
      nationality: formatEnumLabel(item.nationality),
      idTypes: toStringArray(item.idTypes),
      packageTitle: relatedPackage?.title
    };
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
    startDate: Date | string;
    endDate: Date | string;
    budget: string;
    paymentMode: string;
    status: string;
    leadId: number | null;
    packageId: number | null;
    createdAt: Date | string;
    updatedAt: Date | string;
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
