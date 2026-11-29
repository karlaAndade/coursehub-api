import { IsIn, IsNotEmpty, IsString } from 'class-validator'; //1
import { ApiProperty } from '@nestjs/swagger';

export class CreateCourseDto {
  //2
  @ApiProperty({ example: 'Introduction to programming' })
  @IsString() //3
  @IsNotEmpty() //4
  title: string;

  @ApiProperty({ enum: ['beginner', 'intermediate', 'advanced'] })
  @IsIn(['beginner', 'intermediate', 'advanced']) //5
  level: string;
}
