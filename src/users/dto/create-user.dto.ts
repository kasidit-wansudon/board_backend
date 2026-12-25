import { ApiProperty, PickType } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateUserDto {
  @ApiProperty({
    example: 'admin',
    description: 'User ID of the User creator',
  })
  @IsString()
  @IsNotEmpty()
  username: string;

  @ApiProperty({
    example: 'https://i.pravatar.cc/150?img=5',
    description: 'Avatar image URL',
  })
  avatar_url: string;
}

export class LoginDto extends PickType(CreateUserDto, ['username']) {}
