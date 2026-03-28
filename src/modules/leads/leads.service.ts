import { Injectable, NotFoundException } from "@nestjs/common";

import {
  LocalDataService,
  LocalLeadRecord
} from "../../local-data/local-data.service";
import { PrismaService } from "../../prisma/prisma.service";
import {
  formatEnumLabel,
  normalizeEnumValue,
  toDateValue
} from "../../common/utils/domain-format.util";
import { CreateLeadDto, ListLeadsQueryDto, UpdateLeadDto } from "./leads.dto";

@Injectable()
export class LeadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly localData: LocalDataService
  ) {}

  async list(query: ListLeadsQueryDto): Promise<unknown[]> {
    if (!this.prisma.isAvailable()) {
      return this.listLocal(query);
    }

    const where: any = {};
    const search = query.search?.trim();
    const status = normalizeEnumValue(query.status);

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        {
          name: {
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
        }
      ];
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 50;

    const leads = await this.prisma.lead.findMany({
      where,
      orderBy: {
        createdAt: "desc"
      },
      skip: (page - 1) * limit,
      take: limit
    });

    return leads.map((lead) => this.mapLead(lead));
  }

  async get(id: number): Promise<unknown> {
    if (!this.prisma.isAvailable()) {
      return this.getLocal(id);
    }

    const lead = await this.prisma.lead.findUniqueOrThrow({
      where: {
        id
      }
    });

    return this.mapLead(lead);
  }

  async create(dto: CreateLeadDto): Promise<unknown> {
    if (!this.prisma.isAvailable()) {
      return this.createLocal(dto);
    }

    const created = await this.prisma.lead.create({
      data: this.toPersistence(dto, "create")
    });

    return this.mapLead(created);
  }

  async update(id: number, dto: UpdateLeadDto): Promise<unknown> {
    if (!this.prisma.isAvailable()) {
      return this.updateLocal(id, dto);
    }

    const updated = await this.prisma.lead.update({
      where: {
        id
      },
      data: this.toPersistence(dto, "update")
    });

    return this.mapLead(updated);
  }

  async remove(id: number): Promise<void> {
    if (!this.prisma.isAvailable()) {
      await this.removeLocal(id);
      return;
    }

    await this.prisma.lead.delete({
      where: {
        id
      }
    });
  }

  private async listLocal(query: ListLeadsQueryDto): Promise<unknown[]> {
    const search = query.search?.trim().toLowerCase();
    const status = normalizeEnumValue(query.status);
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const state = await this.localData.read();

    return state.leads
      .filter((item) => {
        if (status && item.status !== status) {
          return false;
        }

        if (!search) {
          return true;
        }

        return [item.name, item.email, item.phone, item.destination].some((value) =>
          value.toLowerCase().includes(search)
        );
      })
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .slice((page - 1) * limit, page * limit)
      .map((item) => this.mapLead(item));
  }

  private async getLocal(id: number): Promise<unknown> {
    const state = await this.localData.read();
    const lead = state.leads.find((record) => record.id === id);

    if (!lead) {
      throw new NotFoundException("The requested record does not exist.");
    }

    return this.mapLead(lead);
  }

  private async createLocal(dto: CreateLeadDto): Promise<unknown> {
    return this.localData.mutate((state) => {
      state.counters.leadId += 1;
      const now = new Date().toISOString();
      const travelDate = toDateValue(dto.travelDate)?.toISOString() ?? now;

      const created: LocalLeadRecord = {
        id: state.counters.leadId,
        name: dto.name,
        email: dto.email ?? "",
        phone: dto.phone,
        destination: dto.destination,
        travelType: dto.travelType ?? "Domestic",
        travelDate,
        duration: dto.duration ?? null,
        travelers: dto.travelers,
        budget: dto.budget ?? "",
        leadSource: dto.leadSource ?? "Website",
        notes: dto.notes ?? null,
        status: normalizeEnumValue(dto.status) ?? "NEW",
        assignedTo: dto.assignedTo ?? null,
        assignedName: dto.assignedName ?? null,
        createdAt: now,
        updatedAt: now
      };

      state.leads.push(created);
      return this.mapLead(created);
    });
  }

  private async updateLocal(id: number, dto: UpdateLeadDto): Promise<unknown> {
    return this.localData.mutate((state) => {
      const item = state.leads.find((record) => record.id === id);

      if (!item) {
        throw new NotFoundException("The requested record does not exist.");
      }

      if (dto.name !== undefined) item.name = dto.name;
      if (dto.email !== undefined) item.email = dto.email ?? "";
      if (dto.phone !== undefined) item.phone = dto.phone;
      if (dto.destination !== undefined) item.destination = dto.destination;
      if (dto.travelType !== undefined) item.travelType = dto.travelType;
      if (dto.travelDate !== undefined) {
        item.travelDate = toDateValue(dto.travelDate)?.toISOString() ?? item.travelDate;
      }
      if (dto.duration !== undefined) item.duration = dto.duration ?? null;
      if (dto.travelers !== undefined) item.travelers = dto.travelers;
      if (dto.budget !== undefined) item.budget = dto.budget ?? "";
      if (dto.leadSource !== undefined) item.leadSource = dto.leadSource ?? "";
      if (dto.notes !== undefined) item.notes = dto.notes ?? null;
      if (dto.status !== undefined) {
        item.status = normalizeEnumValue(dto.status) ?? item.status;
      }
      if (dto.assignedTo !== undefined) item.assignedTo = dto.assignedTo ?? null;
      if (dto.assignedName !== undefined) {
        item.assignedName = dto.assignedName ?? null;
      }

      item.updatedAt = new Date().toISOString();
      return this.mapLead(item);
    });
  }

  private async removeLocal(id: number): Promise<void> {
    await this.localData.mutate((state) => {
      const index = state.leads.findIndex((record) => record.id === id);

      if (index === -1) {
        throw new NotFoundException("The requested record does not exist.");
      }

      state.leads.splice(index, 1);
    });
  }

  private toPersistence(
    dto: CreateLeadDto | UpdateLeadDto,
    mode: "create" | "update"
  ): any {
    const travelDate = toDateValue(dto.travelDate);

    return {
      name: dto.name,
      email: dto.email ?? (mode === "create" ? "" : undefined),
      phone: dto.phone,
      destination: dto.destination,
      travelType: dto.travelType ?? (mode === "create" ? "Domestic" : undefined),
      travelDate: travelDate ?? (mode === "create" ? new Date() : undefined),
      duration: dto.duration,
      travelers: dto.travelers,
      budget: dto.budget ?? (mode === "create" ? "" : undefined),
      leadSource: dto.leadSource ?? (mode === "create" ? "Website" : undefined),
      notes: dto.notes,
      status: normalizeEnumValue(dto.status),
      assignedTo: dto.assignedTo,
      assignedName: dto.assignedName
    };
  }

  private mapLead(item: {
    id: number;
    name: string;
    email: string;
    phone: string;
    destination: string;
    travelType: string;
    travelDate: Date | string;
    duration: string | null;
    travelers: number;
    budget: string;
    leadSource: string;
    notes: string | null;
    status: string;
    assignedTo: number | null;
    assignedName: string | null;
    createdAt: Date | string;
    updatedAt: Date | string;
  }): Record<string, unknown> {
    return {
      ...item,
      status: formatEnumLabel(item.status)
    };
  }
}
