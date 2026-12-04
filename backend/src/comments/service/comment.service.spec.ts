import { UserAction, UserRole } from '@galaux/core-types';
import { AuditService } from '../../audit/audit.service';
import { CommentLikesEntity } from '../../typeorm/entities/CommentLikes.entity';
import { CommentsEntity } from '../../typeorm/entities/Comments.entity';
import { PostsEntity } from '../../typeorm/entities/Posts.entity';
import { UsersEntity } from '../../typeorm/entities/Users.entity';
import { CommentStatus } from '@galaux/core-types';
import { CommentService } from './comment.service';

describe('CommentService audit events', () => {
  const makeTransaction = (manager: { getRepository: jest.Mock }) => ({
    transaction: jest.fn(
      async (
        callback: (transactionManager: typeof manager) => Promise<unknown>,
      ) => callback(manager),
    ),
  });

  it('records comment creation without logging comment text', async () => {
    const author = { id: 8 } as UsersEntity;
    const post = { id: 42 } as PostsEntity;
    const savedComment = {
      id: 51,
      author,
      post,
      postId: post.id,
      content: 'Private comment text',
    } as CommentsEntity;
    const commentsRepository = {
      create: jest.fn((comment: Partial<CommentsEntity>) => comment),
      save: jest.fn().mockResolvedValue(savedComment),
      findOne: jest.fn().mockResolvedValue(savedComment),
    };
    const postsRepository = {
      findOne: jest.fn().mockResolvedValue(post),
    };
    const usersRepository = {
      findOne: jest.fn().mockResolvedValue(author),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === CommentsEntity) return commentsRepository;
        if (entity === PostsEntity) return postsRepository;
        return usersRepository;
      }),
    };
    const transaction = makeTransaction(manager);
    const auditService = {
      record: jest.fn().mockResolvedValue(undefined),
    };
    const service = new CommentService(
      { manager: transaction } as never,
      {} as never,
      auditService as unknown as AuditService,
    );

    await expect(
      service.createComment(
        author.id,
        post.id,
        { content: savedComment.content },
        { actorUserId: author.id, ipAddress: '127.0.0.1' },
      ),
    ).resolves.toBe(savedComment);

    expect(auditService.record).toHaveBeenCalledWith(
      {
        userId: author.id,
        action: UserAction.COMMENT_CREATE,
        details: {
          outcome: 'success',
          commentId: savedComment.id,
          postId: post.id,
        },
        actorUserId: author.id,
        ipAddress: '127.0.0.1',
      },
      manager,
    );
    expect(transaction.transaction).toHaveBeenCalledTimes(1);
  });

  it('records the comment author as target when an administrator deletes it', async () => {
    const comment = {
      id: 51,
      author: { id: 8 },
      postId: 42,
    } as CommentsEntity;
    const commentsRepository = {
      findOne: jest.fn().mockResolvedValue(comment),
      remove: jest.fn().mockResolvedValue(comment),
    };
    const manager = {
      getRepository: jest.fn().mockReturnValue(commentsRepository),
    };
    const transaction = makeTransaction(manager);
    const auditService = {
      record: jest.fn().mockResolvedValue(undefined),
    };
    const service = new CommentService(
      { manager: transaction } as never,
      {} as never,
      auditService as unknown as AuditService,
    );

    await service.deleteComment(99, comment.id, [UserRole.ADMIN], {
      actorUserId: 99,
    });

    expect(auditService.record).toHaveBeenCalledWith(
      {
        userId: comment.author.id,
        action: UserAction.COMMENT_DELETE,
        details: {
          outcome: 'success',
          commentId: comment.id,
          postId: comment.postId,
        },
        actorUserId: 99,
      },
      manager,
    );
  });

  it('returns comment like counts and the authenticated user state', async () => {
    const comment = {
      id: 51,
      author: { id: 8, username: 'author' },
      postId: 42,
      content: 'Visible comment',
      status: CommentStatus.APPROVED,
    } as CommentsEntity;
    const queryBuilder = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      addGroupBy: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      setParameter: jest.fn().mockReturnThis(),
      getRawAndEntities: jest.fn().mockResolvedValue({
        entities: [comment],
        raw: [{ likes_count: '3', is_liked_by_me: true }],
      }),
    };
    const commentRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
      count: jest.fn().mockResolvedValue(1),
    };
    const postRepository = {
      exists: jest.fn().mockResolvedValue(true),
    };
    const service = new CommentService(
      commentRepository as never,
      postRepository as never,
      {} as never,
    );

    const result = await service.getCommentsByPost(42, 1, 20, 99);

    expect(result.data[0].likesCount).toBe(3);
    expect(result.data[0].isLikedByMe).toBe(true);
    expect(queryBuilder.setParameter).toHaveBeenCalledWith('currentUserId', 99);
  });

  it('audits a comment like with the comment author as target', async () => {
    const comment = {
      id: 51,
      author: { id: 8 },
      postId: 42,
      status: CommentStatus.APPROVED,
    } as CommentsEntity;
    const commentsRepository = {
      findOne: jest.fn().mockResolvedValue(comment),
    };
    const likesRepository = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((like: Partial<CommentLikesEntity>) => like),
      save: jest.fn().mockResolvedValue(undefined),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) =>
        entity === CommentsEntity ? commentsRepository : likesRepository,
      ),
    };
    const transaction = makeTransaction(manager);
    const auditService = {
      record: jest.fn().mockResolvedValue(undefined),
    };
    const service = new CommentService(
      { manager: transaction } as never,
      {} as never,
      auditService as unknown as AuditService,
    );

    await expect(
      service.toggleLike(99, comment.id, { actorUserId: 99 }),
    ).resolves.toEqual({ liked: true, message: 'Comment liked' });

    expect(auditService.record).toHaveBeenCalledWith(
      {
        userId: 8,
        action: UserAction.COMMENT_LIKE,
        details: {
          outcome: 'success',
          commentId: comment.id,
          postId: comment.postId,
        },
        actorUserId: 99,
      },
      manager,
    );
  });

  it('audits removing a comment like', async () => {
    const comment = {
      id: 51,
      author: { id: 8 },
      postId: 42,
      status: CommentStatus.APPROVED,
    } as CommentsEntity;
    const existingLike = { userId: 99, commentId: comment.id };
    const commentsRepository = {
      findOne: jest.fn().mockResolvedValue(comment),
    };
    const likesRepository = {
      findOne: jest.fn().mockResolvedValue(existingLike),
      remove: jest.fn().mockResolvedValue(existingLike),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) =>
        entity === CommentsEntity ? commentsRepository : likesRepository,
      ),
    };
    const transaction = makeTransaction(manager);
    const auditService = {
      record: jest.fn().mockResolvedValue(undefined),
    };
    const service = new CommentService(
      { manager: transaction } as never,
      {} as never,
      auditService as unknown as AuditService,
    );

    await expect(
      service.toggleLike(99, comment.id, { actorUserId: 99 }),
    ).resolves.toEqual({ liked: false, message: 'Comment unliked' });

    expect(auditService.record).toHaveBeenCalledWith(
      {
        userId: 8,
        action: UserAction.COMMENT_UNLIKE,
        details: {
          outcome: 'success',
          commentId: comment.id,
          postId: comment.postId,
        },
        actorUserId: 99,
      },
      manager,
    );
  });
});
