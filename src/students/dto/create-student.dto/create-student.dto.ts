import { IsBoolean, IsEmail, IsInt, IsString, Max, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateStudentDto {
  @ApiProperty({ example: 'Ada Lovelace' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'ada@example.test' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 22, minimum: 0 })
  @IsInt()
  age: number;

  @ApiProperty({ example: 'Computer Science' })
  @IsString()
  career: string;

  @ApiProperty({ example: 3, minimum: 1, maximum: 10 })
  @IsInt()
  @Min(1)
  @Max(10)
  semester: number;

  @ApiProperty({ example: true })
  @IsBoolean()
  isActive: boolean;
}
