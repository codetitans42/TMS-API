import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query
} from "@nestjs/common";

import {
  CreatePackageDto,
  ListPackagesQueryDto,
  UpdatePackageDto
} from "./packages.dto";
import { PackagesService } from "./packages.service";

@Controller("packages")
export class PackagesController {
  constructor(private readonly packagesService: PackagesService) {}

  @Get()
  list(@Query() query: ListPackagesQueryDto): Promise<unknown[]> {
    return this.packagesService.list(query);
  }

  @Get(":id")
  get(@Param("id", ParseIntPipe) id: number): Promise<unknown> {
    return this.packagesService.get(id);
  }

  @Post()
  create(@Body() dto: CreatePackageDto): Promise<unknown> {
    return this.packagesService.create(dto);
  }

  @Put(":id")
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdatePackageDto
  ): Promise<unknown> {
    return this.packagesService.update(id, dto);
  }

  @Delete(":id")
  remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    return this.packagesService.remove(id);
  }
}
