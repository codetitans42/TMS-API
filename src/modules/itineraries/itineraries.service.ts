import { Injectable } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service";
import {
  formatEnumLabel,
  normalizeEnumValue,
  toDateValue,
  toStringArray
} from "../../common/utils/domain-format.util";
import {
  CreateItineraryDayDto,
  CreateItineraryDto,
  CreateItineraryEventDto,
  ListItinerariesQueryDto,
  UpdateItineraryDto
} from "./itineraries.dto";

@Injectable()
export class ItinerariesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListItinerariesQueryDto): Promise<unknown[]> {
    const where: any = {};
    const search = query.search?.trim();
    const status = normalizeEnumValue(query.status);

    if (status) {
      where.status = status;
    }

    if (query.category?.trim()) {
      where.category = query.category.trim();
    }

    if (search) {
      where.OR = [
        {
          title: {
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
          category: {
            contains: search,
            mode: "insensitive"
          }
        }
      ];
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 50;

    const itineraries = await this.prisma.itinerary.findMany({
      where,
      include: this.includeRelations(),
      orderBy: {
        updatedAt: "desc"
      },
      skip: (page - 1) * limit,
      take: limit
    });

    return itineraries.map((itinerary) => this.mapItinerary(itinerary));
  }

  async get(id: number): Promise<unknown> {
    const itinerary = await this.prisma.itinerary.findUniqueOrThrow({
      where: {
        id
      },
      include: this.includeRelations()
    });

    return this.mapItinerary(itinerary);
  }

  async create(dto: CreateItineraryDto): Promise<unknown> {
    const created = await this.prisma.itinerary.create({
      data: this.toPersistence(dto),
      include: this.includeRelations()
    });

    return this.mapItinerary(created);
  }

  async update(id: number, dto: UpdateItineraryDto): Promise<unknown> {
    const data = this.toPersistence(dto);

    if (dto.days !== undefined) {
      data.days = {
        deleteMany: {},
        create: this.buildDays(dto.days)
      };
    }

    const updated = await this.prisma.itinerary.update({
      where: {
        id
      },
      data,
      include: this.includeRelations()
    });

    return this.mapItinerary(updated);
  }

  async remove(id: number): Promise<void> {
    await this.prisma.itinerary.delete({
      where: {
        id
      }
    });
  }

  private includeRelations(): any {
    return {
      days: {
        orderBy: {
          dayNumber: "asc"
        },
        include: {
          events: {
            orderBy: {
              sortOrder: "asc"
            }
          }
        }
      }
    };
  }

  private toPersistence(dto: CreateItineraryDto | UpdateItineraryDto): any {
    return {
      title: dto.title,
      destination: dto.destination,
      duration: dto.duration,
      dateRange: dto.dateRange,
      idealFor: dto.idealFor,
      category: dto.category,
      startDate: toDateValue(dto.startDate),
      endDate: toDateValue(dto.endDate),
      status: normalizeEnumValue(dto.status),
      bookingId: dto.bookingId,
      leadId: dto.leadId,
      createdBy: dto.createdBy,
      days: dto.days
        ? {
            create: this.buildDays(dto.days)
          }
        : undefined
    };
  }

  private buildDays(days: CreateItineraryDayDto[]): any[] {
    return days.map((day, index) => ({
      dayNumber: day.dayNumber ?? index + 1,
      label: day.label,
      sublabel: day.sublabel,
      date: toDateValue(day.date),
      events: day.events?.length
        ? {
            create: day.events.map((event, eventIndex) =>
              this.buildEvent(event, eventIndex)
            )
          }
        : undefined
    }));
  }

  private buildEvent(
    event: CreateItineraryEventDto,
    eventIndex: number
  ): any {
    return {
      eventType: event.eventType,
      subtype: event.subtype ?? "",
      name: event.name,
      description: event.description,
      location: event.location,
      eventTime: event.eventTime,
      price: event.price,
      bookedThrough: event.bookedThrough,
      confirmation: event.confirmation,
      carrier: event.carrier,
      amenities: event.amenities ?? [],
      imageUrl: event.imageUrl,
      sortOrder: event.sortOrder ?? eventIndex
    };
  }

  private mapItinerary(item: {
    id: number;
    title: string;
    destination: string;
    duration: string;
    dateRange: string;
    idealFor: string;
    category: string;
    startDate: Date | null;
    endDate: Date | null;
    status: string;
    bookingId: number | null;
    leadId: number | null;
    createdBy: number | null;
    createdAt: Date;
    updatedAt: Date;
    days: Array<{
      id: number;
      itineraryId: number;
      dayNumber: number;
      label: string;
      sublabel: string;
      date: Date | null;
      createdAt: Date;
      updatedAt: Date;
      events: Array<{
        id: number;
        dayId: number;
        eventType: string;
        subtype: string;
        name: string;
        description: string | null;
        location: string | null;
        eventTime: string | null;
        price: string | null;
        bookedThrough: string | null;
        confirmation: string | null;
        carrier: string | null;
        amenities: unknown;
        imageUrl: string | null;
        sortOrder: number;
        createdAt: Date;
        updatedAt: Date;
      }>;
    }>;
  }): Record<string, unknown> {
    return {
      ...item,
      status: formatEnumLabel(item.status),
      days: item.days.map((day) => ({
        ...day,
        events: day.events.map((event) => ({
          ...event,
          amenities: toStringArray(event.amenities)
        }))
      }))
    };
  }
}
