import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Repository } from 'typeorm';

// What everybody may see. A column that is added later stays hidden until it is listed.
const PUBLIC_FIELDS = { id: true, username: true, avatar_url: true } as const;
export type PublicUser = Pick<User, keyof typeof PUBLIC_FIELDS>;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}
  async create(createUserDto: CreateUserDto): Promise<User> {
    const { username } = createUserDto;
    if (await this.userRepository.findOne({ where: { username } })) {
      throw new ConflictException(`Username ${username} already exists`);
    }
    return this.userRepository.save(this.userRepository.create(createUserDto));
  }

  findAll(): Promise<PublicUser[]> {
    return this.userRepository.find({
      select: PUBLIC_FIELDS,
      order: { username: 'ASC' },
    });
  }

  async findOne(id: number): Promise<PublicUser> {
    const user = await this.userRepository.findOne({
      select: PUBLIC_FIELDS,
      where: { id },
    });
    if (!user) throw new NotFoundException(`User #${id} not found`);
    return user;
  }

  async findOneByUsername(username: string): Promise<User> {
    let user = await this.userRepository.findOne({ where: { username } });
    if (!user) {
      const avatar_url = `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`;
      user = this.userRepository.create({ username, avatar_url });
      await this.userRepository.save(user);
    }
    return user;
  }

  // update(id: number, updateUserDto: UpdateUserDto) {
  //   return `This action updates a #${id} user`;
  // }
}
