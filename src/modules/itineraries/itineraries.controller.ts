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
  CreateItineraryDto,
  ListItinerariesQueryDto,
  UpdateItineraryDto
} from "./itineraries.dto";
import { ItinerariesService } from "./itineraries.service";

@Controller("itineraries")
export class ItinerariesController {
  constructor(private readonly itinerariesService: ItinerariesService) {}

  @Get()
  list(@Query() query: ListItinerariesQueryDto): Promise<unknown[]> {
    return this.itinerariesService.list(query);
  }

  @Get(":id")
  get(@Param("id", ParseIntPipe) id: number): Promise<unknown> {
    return this.itinerariesService.get(id);
  }

  @Post()
  create(@Body() dto: CreateItineraryDto): Promise<unknown> {
    return this.itinerariesService.create(dto);
  }

  @Put(":id")
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateItineraryDto
  ): Promise<unknown> {
    return this.itinerariesService.update(id, dto);
  }

  @Delete(":id")
  remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    return this.itinerariesService.remove(id);
  }
}
