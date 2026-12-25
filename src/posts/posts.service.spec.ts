import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Post } from './entities/post.entity';
import { PostsService } from './posts.service';

describe('PostsService', () => {
  const dto = {
    user: 'oak',
    category: 'Food',
    title: 'Pad thai',
    content: 'With tamarind',
  };
  const post = { id: 3, ...dto };
  const query = {
    leftJoinAndMapOne: jest.fn().mockReturnThis(),
    loadRelationCountAndMap: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
    getOne: jest.fn(),
  };
  const repo = {
    create: jest.fn((data) => data),
    save: jest.fn(async (data) => Object.assign(data, { id: 3 })),
    preload: jest.fn(),
    remove: jest.fn(async (data) => data),
    createQueryBuilder: jest.fn(() => query),
  };
  const service = new PostsService(repo as unknown as Repository<Post>);

  beforeEach(() => {
    jest.clearAllMocks();
    query.getMany.mockResolvedValue([post]);
    query.getOne.mockResolvedValue(post);
  });

  it('saves a new post and returns it with its id', async () => {
    const { data } = await service.create(dto);
    expect(repo.save).toHaveBeenCalledTimes(1);
    expect(data).toMatchObject(post);
  });

  it.each([undefined, '', '0'])(
    'lists the posts of everybody for the user name %p, newest first',
    async (username) => {
      await expect(service.findAll(username)).resolves.toEqual([post]);
      expect(query.where).not.toHaveBeenCalled();
      expect(query.orderBy).toHaveBeenCalledWith('post.created_at', 'DESC');
    },
  );

  it('lists only the posts of one user', async () => {
    await service.findAll('oak');
    expect(query.where).toHaveBeenCalledWith('user.username = :username', {
      username: 'oak',
    });
  });

  it('counts the comments of a post', async () => {
    await expect(service.findOne(3)).resolves.toEqual(post);
    expect(query.where).toHaveBeenCalledWith('post.id = :id', { id: 3 });
    expect(query.loadRelationCountAndMap).toHaveBeenCalledWith(
      'post.commentCount',
      'post.comments',
    );
  });

  it('changes only the given fields', async () => {
    repo.preload.mockResolvedValue({ ...post, title: 'Tom yam' });
    const { data } = await service.update(3, { title: 'Tom yam' });
    expect(repo.preload).toHaveBeenCalledWith({ id: 3, title: 'Tom yam' });
    expect(repo.save).toHaveBeenCalledWith(data);
    expect(data.title).toBe('Tom yam');
  });

  it('deletes a post', async () => {
    await service.remove(3);
    expect(repo.remove).toHaveBeenCalledWith(post);
  });

  it('answers 404 for an unknown post and changes nothing', async () => {
    query.getOne.mockResolvedValue(null);
    repo.preload.mockResolvedValue(undefined);
    await expect(service.findOne(9)).rejects.toThrow(NotFoundException);
    await expect(service.update(9, dto)).rejects.toThrow(NotFoundException);
    await expect(service.remove(9)).rejects.toThrow(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
    expect(repo.remove).not.toHaveBeenCalled();
  });
});
