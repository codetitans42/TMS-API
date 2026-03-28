import { Injectable, NotFoundException } from "@nestjs/common";

import {
  LocalDataService,
  LocalItineraryDayRecord,
  LocalItineraryEventRecord,
  LocalItineraryRecord
} from "../../local-data/local-data.service";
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
  constructor(
    private readonly prisma: PrismaService,
    private readonly localData: LocalDataService
  ) {}

  async list(query: ListItinerariesQueryDto): Promise<unknown[]> {
    if (!this.prisma.isAvailable()) {
      return this.listLocal(query);
    }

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
    if (!this.prisma.isAvailable()) {
      return this.getLocal(id);
    }

    const itinerary = await this.prisma.itinerary.findUniqueOrThrow({
      where: {
        id
      },
      include: this.includeRelations()
    });

    return this.mapItinerary(itinerary);
  }

  async create(dto: CreateItineraryDto): Promise<unknown> {
    if (!this.prisma.isAvailable()) {
      return this.createLocal(dto);
    }

    const created = await this.prisma.itinerary.create({
      data: this.toPersistence(dto),
      include: this.includeRelations()
    });

    return this.mapItinerary(created);
  }

  async update(id: number, dto: UpdateItineraryDto): Promise<unknown> {
    if (!this.prisma.isAvailable()) {
      return this.updateLocal(id, dto);
    }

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
    if (!this.prisma.isAvailable()) {
      await this.removeLocal(id);
      return;
    }

    await this.prisma.itinerary.delete({
      where: {
        id
      }
    });
  }

  private async listLocal(query: ListItinerariesQueryDto): Promise<unknown[]> {
    const search = query.search?.trim().toLowerCase();
    const status = normalizeEnumValue(query.status);
    const category = query.category?.trim().toLowerCase();
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const state = await this.localData.read();

    return state.itineraries
      .filter((item) => {
        if (status && item.status !== status) {
          return false;
        }

        if (category && item.category.toLowerCase() !== category) {
          return false;
        }

        if (!search) {
          return true;
        }

        return [item.title, item.destination, item.category].some((value) =>
          value.toLowerCase().includes(search)
        );
      })
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
      .slice((page - 1) * limit, page * limit)
      .map((item) => this.mapItinerary(item));
  }

  private async getLocal(id: number): Promise<unknown> {
    const state = await this.localData.read();
    const item = state.itineraries.find((record) => record.id === id);

    if (!item) {
      throw new NotFoundException("The requested record does not exist.");
    }

    return this.mapItinerary(item);
  }

  private async createLocal(dto: CreateItineraryDto): Promise<unknown> {
    return this.localData.mutate((state) => {
      state.counters.itineraryId += 1;
      const now = new Date().toISOString();
      const created: LocalItineraryRecord = {
        id: state.counters.itineraryId,
        title: dto.title,
        destination: dto.destination,
        duration: dto.duration,
        dateRange: dto.dateRange,
        idealFor: dto.idealFor,
        category: dto.category,
        startDate: toDateValue(dto.startDate)?.toISOString() ?? null,
        endDate: toDateValue(dto.endDate)?.toISOString() ?? null,
        status: normalizeEnumValue(dto.status) ?? "DRAFT",
        bookingId: dto.bookingId ?? null,
        leadId: dto.leadId ?? null,
        createdBy: dto.createdBy ?? null,
        createdAt: now,
        updatedAt: now,
        days: this.buildLocalDays(
          state,
          dto.days ?? [],
          state.counters.itineraryId,
          now
        )
      };

      state.itineraries.push(created);
      return this.mapItinerary(created);
    });
  }

  private async updateLocal(
    id: number,
    dto: UpdateItineraryDto
  ): Promise<unknown> {
    return this.localData.mutate((state) => {
      const item = state.itineraries.find((record) => record.id === id);

      if (!item) {
        throw new NotFoundException("The requested record does not exist.");
      }

      if (dto.title !== undefined) item.title = dto.title;
      if (dto.destination !== undefined) item.destination = dto.destination;
      if (dto.duration !== undefined) item.duration = dto.duration;
      if (dto.dateRange !== undefined) item.dateRange = dto.dateRange;
      if (dto.idealFor !== undefined) item.idealFor = dto.idealFor;
      if (dto.category !== undefined) item.category = dto.category;
      if (dto.startDate !== undefined) {
        item.startDate = toDateValue(dto.startDate)?.toISOString() ?? null;
      }
      if (dto.endDate !== undefined) {
        item.endDate = toDateValue(dto.endDate)?.toISOString() ?? null;
      }
      if (dto.status !== undefined) {
        item.status = normalizeEnumValue(dto.status) ?? item.status;
      }
      if (dto.bookingId !== undefined) item.bookingId = dto.bookingId ?? null;
      if (dto.leadId !== undefined) item.leadId = dto.leadId ?? null;
      if (dto.createdBy !== undefined) item.createdBy = dto.createdBy ?? null;
      if (dto.days !== undefined) {
        item.days = this.buildLocalDays(
          state,
          dto.days,
          item.id,
          new Date().toISOString()
        );
      }

      item.updatedAt = new Date().toISOString();
      return this.mapItinerary(item);
    });
  }

  private async removeLocal(id: number): Promise<void> {
    await this.localData.mutate((state) => {
      const index = state.itineraries.findIndex((record) => record.id === id);

      if (index === -1) {
        throw new NotFoundException("The requested record does not exist.");
      }

      state.itineraries.splice(index, 1);
    });
  }

  private buildLocalDays(
    state: {
      counters: {
        itineraryDayId: number;
        itineraryEventId: number;
      };
    },
    days: CreateItineraryDayDto[],
    itineraryId: number,
    timestamp: string
  ): LocalItineraryDayRecord[] {
    return days.map((day, index) => {
      state.counters.itineraryDayId += 1;
      const dayId = state.counters.itineraryDayId;

      return {
        id: dayId,
        itineraryId,
        dayNumber: day.dayNumber ?? index + 1,
        label: day.label,
        sublabel: day.sublabel,
        date: toDateValue(day.date)?.toISOString() ?? null,
        createdAt: timestamp,
        updatedAt: timestamp,
        events: this.buildLocalEvents(state, day.events ?? [], dayId, timestamp)
      };
    });
  }

  private buildLocalEvents(
    state: {
      counters: {
        itineraryEventId: number;
      };
    },
    events: CreateItineraryEventDto[],
    dayId: number,
    timestamp: string
  ): LocalItineraryEventRecord[] {
    return events.map((event, eventIndex) => {
      state.counters.itineraryEventId += 1;

      return {
        id: state.counters.itineraryEventId,
        dayId,
        eventType: event.eventType,
        subtype: event.subtype ?? "",
        name: event.name,
        description: event.description ?? null,
        location: event.location ?? null,
        eventTime: event.eventTime ?? null,
        price: event.price ?? null,
        bookedThrough: event.bookedThrough ?? null,
        confirmation: event.confirmation ?? null,
        carrier: event.carrier ?? null,
        amenities: event.amenities ?? [],
        imageUrl: event.imageUrl ?? null,
        sortOrder: event.sortOrder ?? eventIndex,
        createdAt: timestamp,
        updatedAt: timestamp
      };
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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private mapItinerary(item: any): Record<string, unknown> {
    return {
      ...item,
      status: formatEnumLabel(item.status),
      days: item.days.map((day: any) => ({
        ...day,
        events: day.events.map((event: any) => ({
          ...event,
          amenities: toStringArray(event.amenities)
        }))
      }))
    };
  }
}
