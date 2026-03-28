import { Injectable } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service";
import {
  formatEnumLabel,
  normalizeEnumValue
} from "../../common/utils/domain-format.util";
import {
  CreatePackageDto,
  ListPackagesQueryDto,
  UpdatePackageDto
} from "./packages.dto";

@Injectable()
export class PackagesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListPackagesQueryDto): Promise<unknown[]> {
    const where: any = {};
    const search = query.search?.trim();
    const status = normalizeEnumValue(query.status);
    const type = normalizeEnumValue(query.type);

    if (status) {
      where.status = status;
    } else {
      where.status = {
        not: "DELETED"
      };
    }

    if (type) {
      where.type = type;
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
          code: {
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

    const packages = await this.prisma.package.findMany({
      where,
      orderBy: {
        updatedAt: "desc"
      },
      skip: (page - 1) * limit,
      take: limit
    });

    return packages.map((item) => this.mapPackage(item));
  }

  async get(id: number): Promise<unknown> {
    const item = await this.prisma.package.findUniqueOrThrow({
      where: {
        id
      }
    });

    return this.mapPackage(item);
  }

  async create(dto: CreatePackageDto): Promise<unknown> {
    const created = await this.prisma.package.create({
      data: this.toPersistence(dto)
    });

    return this.mapPackage(created);
  }

  async update(id: number, dto: UpdatePackageDto): Promise<unknown> {
    const updated = await this.prisma.package.update({
      where: {
        id
      },
      data: this.toPersistence(dto)
    });

    return this.mapPackage(updated);
  }

  async remove(id: number): Promise<void> {
    await this.prisma.package.update({
      where: {
        id
      },
      data: {
        status: "DELETED",
        deletedAt: new Date()
      }
    });
  }

  private toPersistence(dto: CreatePackageDto | UpdatePackageDto): any {
    const normalizedStatus = normalizeEnumValue(dto.status);

    return {
      code: dto.code,
      title: dto.title,
      destination: dto.destination,
      duration: dto.duration,
      type: normalizeEnumValue(dto.type),
      description: dto.description,
      price: dto.price,
      priceAdult: dto.priceAdult,
      priceChild: dto.priceChild,
      groupMin: dto.groupMin,
      groupMax: dto.groupMax,
      seasonStartMonth: dto.seasonStartMonth,
      seasonEndMonth: dto.seasonEndMonth,
      inclusions: dto.inclusions,
      exclusions: dto.exclusions,
      addOns: dto.addOns,
      coverImageUrl: dto.coverImageUrl ?? dto.coverImage,
      privacyPolicyUrl: dto.privacyPolicyUrl,
      termsAndConditionsUrl: dto.termsAndConditionsUrl,
      status: normalizedStatus,
      deletedAt:
        normalizedStatus === undefined
          ? undefined
          : normalizedStatus === "DELETED"
            ? new Date()
            : null
    };
  }

  private mapPackage(item: {
    id: number;
    code: string;
    title: string;
    destination: string;
    duration: string;
    type: string;
    description: string | null;
    price: number | null;
    priceAdult: number | null;
    priceChild: number | null;
    groupMin: number | null;
    groupMax: number | null;
    seasonStartMonth: number | null;
    seasonEndMonth: number | null;
    inclusions: unknown;
    exclusions: unknown;
    addOns: unknown;
    coverImageUrl: string | null;
    privacyPolicyUrl: string | null;
    termsAndConditionsUrl: string | null;
    status: string;
    deletedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }): Record<string, unknown> {
    return {
      ...item,
      type: formatEnumLabel(item.type),
      status: formatEnumLabel(item.status),
      coverImage: item.coverImageUrl
    };
  }
}
