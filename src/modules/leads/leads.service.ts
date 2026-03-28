import { Injectable } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service";
import {
  formatEnumLabel,
  normalizeEnumValue,
  toDateValue
} from "../../common/utils/domain-format.util";
import { CreateLeadDto, ListLeadsQueryDto, UpdateLeadDto } from "./leads.dto";

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListLeadsQueryDto): Promise<unknown[]> {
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
    const lead = await this.prisma.lead.findUniqueOrThrow({
      where: {
        id
      }
    });

    return this.mapLead(lead);
  }

  async create(dto: CreateLeadDto): Promise<unknown> {
    const created = await this.prisma.lead.create({
      data: this.toPersistence(dto, "create")
    });

    return this.mapLead(created);
  }

  async update(id: number, dto: UpdateLeadDto): Promise<unknown> {
    const updated = await this.prisma.lead.update({
      where: {
        id
      },
      data: this.toPersistence(dto, "update")
    });

    return this.mapLead(updated);
  }

  async remove(id: number): Promise<void> {
    await this.prisma.lead.delete({
      where: {
        id
      }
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
    travelDate: Date;
    duration: string | null;
    travelers: number;
    budget: string;
    leadSource: string;
    notes: string | null;
    status: string;
    assignedTo: number | null;
    assignedName: string | null;
    createdAt: Date;
    updatedAt: Date;
  }): Record<string, unknown> {
    return {
      ...item,
      status: formatEnumLabel(item.status)
    };
  }
}
