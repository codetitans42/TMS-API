import { PartialType } from "@nestjs/mapped-types";
import { Type } from "class-transformer";
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  Min
} from "class-validator";

export class CreatePackageDto {
  @IsString()
  @IsNotEmpty()
  code!: string;

  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  destination!: string;

  @IsString()
  @IsNotEmpty()
  duration!: string;

  @IsString()
  @IsNotEmpty()
  type!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  price?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  priceAdult?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  priceChild?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  groupMin?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  groupMax?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  seasonStartMonth?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  seasonEndMonth?: number;

  @IsOptional()
  @IsArray()
  inclusions?: string[];

  @IsOptional()
  @IsArray()
  exclusions?: string[];

  @IsOptional()
  @IsArray()
  addOns?: Record<string, unknown>[];

  @IsOptional()
  @IsString()
  coverImage?: string;

  @IsOptional()
  @IsString()
  @IsUrl(
    {
      require_tld: false
    },
    {
      message: "coverImageUrl must be a valid URL"
    }
  )
  coverImageUrl?: string;

  @IsOptional()
  @IsString()
  @IsUrl(
    {
      require_tld: false
    },
    {
      message: "privacyPolicyUrl must be a valid URL"
    }
  )
  privacyPolicyUrl?: string;

  @IsOptional()
  @IsString()
  @IsUrl(
    {
      require_tld: false
    },
    {
      message: "termsAndConditionsUrl must be a valid URL"
    }
  )
  termsAndConditionsUrl?: string;

  @IsOptional()
  @IsString()
  status?: string;
}

export class UpdatePackageDto extends PartialType(CreatePackageDto) {}

export class ListPackagesQueryDto {
  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
