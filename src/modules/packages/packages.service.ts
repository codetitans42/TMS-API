import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";

import {
  LocalDataService,
  LocalPackageRecord
} from "../../local-data/local-data.service";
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
  constructor(
    private readonly prisma: PrismaService,
    private readonly localData: LocalDataService
  ) {}

  async list(query: ListPackagesQueryDto): Promise<unknown[]> {
    if (!this.prisma.isAvailable()) {
      return this.listLocal(query);
    }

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
    if (!this.prisma.isAvailable()) {
      return this.getLocal(id);
    }

    const item = await this.prisma.package.findUniqueOrThrow({
      where: {
        id
      }
    });

    return this.mapPackage(item);
  }

  async create(dto: CreatePackageDto): Promise<unknown> {
    if (!this.prisma.isAvailable()) {
      return this.createLocal(dto);
    }

    const created = await this.prisma.package.create({
      data: this.toPersistence(dto)
    });

    return this.mapPackage(created);
  }

  async update(id: number, dto: UpdatePackageDto): Promise<unknown> {
    if (!this.prisma.isAvailable()) {
      return this.updateLocal(id, dto);
    }

    const updated = await this.prisma.package.update({
      where: {
        id
      },
      data: this.toPersistence(dto)
    });

    return this.mapPackage(updated);
  }

  async remove(id: number): Promise<void> {
    if (!this.prisma.isAvailable()) {
      await this.removeLocal(id);
      return;
    }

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

  private async listLocal(query: ListPackagesQueryDto): Promise<unknown[]> {
    const search = query.search?.trim().toLowerCase();
    const status = normalizeEnumValue(query.status);
    const type = normalizeEnumValue(query.type);
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const state = await this.localData.read();

    return state.packages
      .filter((item) => {
        if (status) {
          if (item.status !== status) {
            return false;
          }
        } else if (item.status === "DELETED") {
          return false;
        }

        if (type && item.type !== type) {
          return false;
        }

        if (!search) {
          return true;
        }

        return [item.title, item.code, item.destination].some((value) =>
          value.toLowerCase().includes(search)
        );
      })
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
      .slice((page - 1) * limit, page * limit)
      .map((item) => this.mapPackage(item));
  }

  private async getLocal(id: number): Promise<unknown> {
    const state = await this.localData.read();
    const item = state.packages.find((record) => record.id === id);

    if (!item) {
      throw new NotFoundException("The requested record does not exist.");
    }

    return this.mapPackage(item);
  }

  private async createLocal(dto: CreatePackageDto): Promise<unknown> {
    return this.localData.mutate((state) => {
      if (state.packages.some((item) => item.code === dto.code)) {
        throw new ConflictException(
          "A record with the same unique field already exists."
        );
      }

      state.counters.packageId += 1;
      const now = new Date().toISOString();
      const normalizedStatus = normalizeEnumValue(dto.status) ?? "DRAFT";

      const created: LocalPackageRecord = {
        id: state.counters.packageId,
        code: dto.code,
        title: dto.title,
        destination: dto.destination,
        duration: dto.duration,
        type: normalizeEnumValue(dto.type) ?? "DOMESTIC",
        description: dto.description ?? null,
        price: dto.price ?? null,
        priceAdult: dto.priceAdult ?? null,
        priceChild: dto.priceChild ?? null,
        groupMin: dto.groupMin ?? null,
        groupMax: dto.groupMax ?? null,
        seasonStartMonth: dto.seasonStartMonth ?? null,
        seasonEndMonth: dto.seasonEndMonth ?? null,
        inclusions: dto.inclusions ?? [],
        exclusions: dto.exclusions ?? [],
        addOns: dto.addOns ?? [],
        coverImageUrl: dto.coverImageUrl ?? dto.coverImage ?? null,
        privacyPolicyUrl: dto.privacyPolicyUrl ?? null,
        termsAndConditionsUrl: dto.termsAndConditionsUrl ?? null,
        status: normalizedStatus,
        deletedAt: normalizedStatus === "DELETED" ? now : null,
        createdAt: now,
        updatedAt: now
      };

      state.packages.push(created);
      return this.mapPackage(created);
    });
  }

  private async updateLocal(id: number, dto: UpdatePackageDto): Promise<unknown> {
    return this.localData.mutate((state) => {
      const item = state.packages.find((record) => record.id === id);

      if (!item) {
        throw new NotFoundException("The requested record does not exist.");
      }

      if (
        dto.code &&
        state.packages.some((record) => record.code === dto.code && record.id !== id)
      ) {
        throw new ConflictException(
          "A record with the same unique field already exists."
        );
      }

      const normalizedStatus = normalizeEnumValue(dto.status);

      if (dto.code !== undefined) item.code = dto.code;
      if (dto.title !== undefined) item.title = dto.title;
      if (dto.destination !== undefined) item.destination = dto.destination;
      if (dto.duration !== undefined) item.duration = dto.duration;
      if (dto.type !== undefined) {
        item.type = normalizeEnumValue(dto.type) ?? item.type;
      }
      if (dto.description !== undefined) item.description = dto.description ?? null;
      if (dto.price !== undefined) item.price = dto.price ?? null;
      if (dto.priceAdult !== undefined) item.priceAdult = dto.priceAdult ?? null;
      if (dto.priceChild !== undefined) item.priceChild = dto.priceChild ?? null;
      if (dto.groupMin !== undefined) item.groupMin = dto.groupMin ?? null;
      if (dto.groupMax !== undefined) item.groupMax = dto.groupMax ?? null;
      if (dto.seasonStartMonth !== undefined) {
        item.seasonStartMonth = dto.seasonStartMonth ?? null;
      }
      if (dto.seasonEndMonth !== undefined) {
        item.seasonEndMonth = dto.seasonEndMonth ?? null;
      }
      if (dto.inclusions !== undefined) item.inclusions = dto.inclusions ?? [];
      if (dto.exclusions !== undefined) item.exclusions = dto.exclusions ?? [];
      if (dto.addOns !== undefined) item.addOns = dto.addOns ?? [];
      if (dto.coverImage !== undefined || dto.coverImageUrl !== undefined) {
        item.coverImageUrl = dto.coverImageUrl ?? dto.coverImage ?? null;
      }
      if (dto.privacyPolicyUrl !== undefined) {
        item.privacyPolicyUrl = dto.privacyPolicyUrl ?? null;
      }
      if (dto.termsAndConditionsUrl !== undefined) {
        item.termsAndConditionsUrl = dto.termsAndConditionsUrl ?? null;
      }
      if (normalizedStatus !== undefined) {
        item.status = normalizedStatus;
        item.deletedAt =
          normalizedStatus === "DELETED" ? new Date().toISOString() : null;
      }

      item.updatedAt = new Date().toISOString();
      return this.mapPackage(item);
    });
  }

  private async removeLocal(id: number): Promise<void> {
    await this.localData.mutate((state) => {
      const item = state.packages.find((record) => record.id === id);

      if (!item) {
        throw new NotFoundException("The requested record does not exist.");
      }

      item.status = "DELETED";
      item.deletedAt = new Date().toISOString();
      item.updatedAt = item.deletedAt;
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
    deletedAt: Date | string | null;
    createdAt: Date | string;
    updatedAt: Date | string;
  }): Record<string, unknown> {
    return {
      ...item,
      type: formatEnumLabel(item.type),
      status: formatEnumLabel(item.status),
      coverImage: item.coverImageUrl
    };
  }
}
