import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CommentsService } from './comment.service';
import { Comment } from './entities/comment.entity';
import { Repository } from 'typeorm';

describe('CommentsService', () => {
  let service: CommentsService;
  let repo: Partial<Repository<Comment>>;
  let mockQueryBuilder: any;
  const mockComment = {
    id: 1,
    text: 'c1',
    post_id: 7,
    created_by: 'u1',
    created_at: new Date(),
  } as Comment;
  const mockComments = [mockComment];

  beforeEach(async () => {
    // Mock QueryBuilder for findByPost
    mockQueryBuilder = {
      leftJoinAndMapOne: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue(mockComments),
    };
    // Mock repository
    repo = {
      create: jest.fn().mockReturnValue(mockComment),
      save: jest.fn(async (comment) => comment) as any,
      createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
      findOneBy: jest.fn().mockResolvedValue({ ...mockComment }),
      remove: jest.fn().mockResolvedValue(mockComment),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommentsService,
        { provide: getRepositoryToken(Comment), useValue: repo },
      ],
    }).compile();

    service = module.get<CommentsService>(CommentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findByPost', () => {
    it('should return comments for a given post', async () => {
      const postId = 7;
      const result = await service.findByPost(postId);
      expect(repo.createQueryBuilder).toHaveBeenCalledWith('comment');
      expect(mockQueryBuilder.leftJoinAndMapOne).toHaveBeenCalled();
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'comment.post_id = :postId',
        { postId },
      );
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'comment.created_at',
        'DESC',
      );
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
      expect(result).toEqual(mockComments);
    });
  });

  describe('findOne', () => {
    it('should return a comment of the post', async () => {
      const result = await service.findOne(7, 1);
      expect(repo.findOneBy).toHaveBeenCalledWith({ id: 1, post_id: 7 });
      expect(result).toEqual(mockComment);
    });
  });

  describe('create', () => {
    it('should create and save a comment', async () => {
      const dto = { text: 'c1', post_id: 7, created_by: 'u1' };
      const result = await service.create(dto);
      expect(repo.create).toHaveBeenCalledWith({
        text: 'c1',
        created_by: 'u1',
        post: { id: 7 },
      });
      expect(repo.save).toHaveBeenCalledWith(mockComment);
      expect(result).toEqual(mockComment);
    });
  });

  describe('update', () => {
    it('should change the text and nothing else', async () => {
      const dto = { text: 'updated', created_by: 'somebody else', post_id: 8 };
      const result = await service.update(7, 1, dto);
      expect(repo.save).toHaveBeenCalledWith({
        ...mockComment,
        text: 'updated',
      });
      expect(result.created_by).toBe('u1');
      expect(result.post_id).toBe(7);
    });
  });

  describe('remove', () => {
    it('should delete a comment', async () => {
      await service.remove(7, 1);
      expect(repo.remove).toHaveBeenCalledWith(mockComment);
    });
  });

  it('answers 404 for a comment that is not in the post', async () => {
    (repo.findOneBy as jest.Mock).mockResolvedValue(null);
    await expect(service.findOne(8, 1)).rejects.toThrow(NotFoundException);
    await expect(service.update(8, 1, { text: 'x' })).rejects.toThrow(
      NotFoundException,
    );
    await expect(service.remove(8, 1)).rejects.toThrow(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
    expect(repo.remove).not.toHaveBeenCalled();
  });
});
