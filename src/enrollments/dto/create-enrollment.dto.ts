import { IsInt, IsPositive } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateEnrollmentDto {
  @ApiProperty({ example: 15, minimum: 1 })
  @IsInt()
  @IsPositive()
  studentId: number;

  @ApiProperty({ example: 4, minimum: 1 })
  @IsInt()
  @IsPositive()
  courseId: number;
}
