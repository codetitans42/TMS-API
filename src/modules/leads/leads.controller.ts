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

import { CreateLeadDto, ListLeadsQueryDto, UpdateLeadDto } from "./leads.dto";
import { LeadsService } from "./leads.service";

@Controller("leads")
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Get()
  list(@Query() query: ListLeadsQueryDto): Promise<unknown[]> {
    return this.leadsService.list(query);
  }

  @Get(":id")
  get(@Param("id", ParseIntPipe) id: number): Promise<unknown> {
    return this.leadsService.get(id);
  }

  @Post()
  create(@Body() dto: CreateLeadDto): Promise<unknown> {
    return this.leadsService.create(dto);
  }

  @Put(":id")
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateLeadDto
  ): Promise<unknown> {
    return this.leadsService.update(id, dto);
  }

  @Delete(":id")
  remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    return this.leadsService.remove(id);
  }
}
