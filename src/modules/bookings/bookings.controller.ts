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
  CreateBookingDto,
  ListBookingsQueryDto,
  UpdateBookingDto
} from "./bookings.dto";
import { BookingsService } from "./bookings.service";

@Controller("bookings")
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  list(@Query() query: ListBookingsQueryDto): Promise<unknown[]> {
    return this.bookingsService.list(query);
  }

  @Get(":id")
  get(@Param("id", ParseIntPipe) id: number): Promise<unknown> {
    return this.bookingsService.get(id);
  }

  @Post()
  create(@Body() dto: CreateBookingDto): Promise<unknown> {
    return this.bookingsService.create(dto);
  }

  @Put(":id")
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateBookingDto
  ): Promise<unknown> {
    return this.bookingsService.update(id, dto);
  }

  @Delete(":id")
  remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    return this.bookingsService.remove(id);
  }
}
