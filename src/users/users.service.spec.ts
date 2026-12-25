import { ConflictException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

describe('UsersService', () => {
  const repo = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((data) => data),
    save: jest.fn(async (data) => ({ id: 1, ...data })),
  };
  const service = new UsersService(repo as unknown as Repository<User>);
  const dto = { username: 'admin', avatar_url: 'https://example.com/a.png' };

  beforeEach(() => jest.clearAllMocks());

  it('returns the saved user', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.create(dto)).resolves.toEqual({ id: 1, ...dto });
  });

  it('answers 409 for a taken username instead of losing the error', async () => {
    repo.findOne.mockResolvedValue({ id: 1, ...dto });
    await expect(service.create(dto)).rejects.toThrow(ConflictException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('creates an unknown user on login and reuses a known one', async () => {
    repo.findOne.mockResolvedValueOnce(null);
    const created = await service.findOneByUsername('oak');
    expect(created.username).toBe('oak');
    repo.findOne.mockResolvedValueOnce(created);
    await expect(service.findOneByUsername('oak')).resolves.toBe(created);
    expect(repo.save).toHaveBeenCalledTimes(1);
  });

  it('reads only the public fields of users', async () => {
    const select = { id: true, username: true, avatar_url: true };
    const user = { id: 1, ...dto };
    repo.find.mockResolvedValue([user]);
    await expect(service.findAll()).resolves.toEqual([user]);
    expect(repo.find).toHaveBeenCalledWith(expect.objectContaining({ select }));

    repo.findOne.mockResolvedValue(user);
    await expect(service.findOne(1)).resolves.toEqual(user);
    expect(repo.findOne).toHaveBeenCalledWith({ select, where: { id: 1 } });
  });

  it('answers 404 for an unknown user', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.findOne(9)).rejects.toThrow(NotFoundException);
  });
});
