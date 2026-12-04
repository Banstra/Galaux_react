import { UserAction, UserRole } from '@galaux/core-types';
import { AuditService } from '../../audit/audit.service';
import { PostImagesEntity } from '../../typeorm/entities/PostImages.entity';
import { PostLikesEntity } from '../../typeorm/entities/PostLikes.entity';
import { PostsEntity } from '../../typeorm/entities/Posts.entity';
import { UsersEntity } from '../../typeorm/entities/Users.entity';
import { PostService } from './post.service';

describe('PostService audit events', () => {
  const makeTransaction = (manager: { getRepository: jest.Mock }) => ({
    transaction: jest.fn(
      async (
        callback: (transactionManager: typeof manager) => Promise<unknown>,
      ) => callback(manager),
    ),
  });

  it('records post creation without logging the post content', async () => {
    const author = { id: 8 } as UsersEntity;
    const savedPost = {
      id: 42,
      author,
      title: 'Release notes',
      content: 'Private draft text',
      serverId: null,
      postImages: [],
    } as unknown as PostsEntity;
    const postsRepository = {
      create: jest.fn((post: Partial<PostsEntity>) => post),
      save: jest.fn().mockResolvedValue(savedPost),
      findOne: jest.fn().mockResolvedValue(savedPost),
    };
    const imagesRepository = {
      create: jest.fn((image: Partial<PostImagesEntity>) => image),
      save: jest.fn().mockResolvedValue([]),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) =>
        entity === PostsEntity ? postsRepository : imagesRepository,
      ),
    };
    const transaction = makeTransaction(manager);
    const auditService = {
      record: jest.fn().mockResolvedValue(undefined),
    };
    const service = new PostService(
      { manager: transaction } as never,
      { findOne: jest.fn().mockResolvedValue(author) } as never,
      {} as never,
      auditService as unknown as AuditService,
    );

    await expect(
      service.createPost(
        author.id,
        [UserRole.PLAYER],
        {
          title: savedPost.title,
          content: savedPost.content,
        },
        { actorUserId: author.id, ipAddress: '127.0.0.1' },
      ),
    ).resolves.toBe(savedPost);

    expect(auditService.record).toHaveBeenCalledWith(
      {
        userId: author.id,
        action: UserAction.POST_CREATE,
        details: {
          outcome: 'success',
          postId: savedPost.id,
          serverId: null,
        },
        actorUserId: author.id,
        ipAddress: '127.0.0.1',
      },
      manager,
    );
    expect(transaction.transaction).toHaveBeenCalledTimes(1);
  });

  it('records only the fields changed when updating a post', async () => {
    const post = {
      id: 42,
      author: { id: 8 },
      title: 'Release notes',
      content: 'Old content',
      postImages: [],
    } as unknown as PostsEntity;
    const postsRepository = {
      findOne: jest.fn().mockResolvedValue(post),
      save: jest.fn().mockResolvedValue(post),
    };
    const imagesRepository = {
      create: jest.fn(),
      save: jest.fn(),
      remove: jest.fn(),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) =>
        entity === PostsEntity ? postsRepository : imagesRepository,
      ),
    };
    const transaction = makeTransaction(manager);
    const auditService = {
      record: jest.fn().mockResolvedValue(undefined),
    };
    const service = new PostService(
      { manager: transaction } as never,
      {} as never,
      {} as never,
      auditService as unknown as AuditService,
    );

    await service.updatePost(
      8,
      post.id,
      { content: 'New content' },
      { actorUserId: 8 },
    );

    expect(auditService.record).toHaveBeenCalledWith(
      {
        userId: 8,
        action: UserAction.POST_UPDATE,
        details: {
          outcome: 'success',
          postId: post.id,
          changedFields: ['content'],
        },
        actorUserId: 8,
      },
      manager,
    );
  });

  it('persists a denied post deletion attempt outside the rolled-back transaction', async () => {
    const post = {
      id: 42,
      serverId: 3,
      author: { id: 8 },
    } as PostsEntity;
    const postsRepository = {
      findOne: jest.fn().mockResolvedValue(post),
    };
    const manager = {
      getRepository: jest.fn().mockReturnValue(postsRepository),
    };
    const transaction = makeTransaction(manager);
    const auditService = {
      record: jest.fn().mockResolvedValue(undefined),
    };
    const service = new PostService(
      { manager: transaction } as never,
      {} as never,
      {} as never,
      auditService as unknown as AuditService,
    );

    await expect(
      service.deletePost(99, post.id, [UserRole.PLAYER], {
        actorUserId: 99,
      }),
    ).rejects.toThrow('You can only delete your own posts');

    expect(auditService.record).toHaveBeenCalledWith({
      userId: 8,
      action: UserAction.POST_DELETE,
      details: {
        outcome: 'failure',
        reason: 'permission_denied',
        postId: post.id,
      },
      actorUserId: 99,
    });
  });

  it('audits a post like with the post author as target', async () => {
    const post = { id: 42, author: { id: 8 } } as unknown as PostsEntity;
    const postsRepository = {
      findOne: jest.fn().mockResolvedValue(post),
    };
    const likesRepository = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((like: Partial<PostLikesEntity>) => like),
      save: jest.fn().mockResolvedValue(undefined),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) =>
        entity === PostsEntity ? postsRepository : likesRepository,
      ),
    };
    const transaction = makeTransaction(manager);
    const auditService = {
      record: jest.fn().mockResolvedValue(undefined),
    };
    const service = new PostService(
      { manager: transaction } as never,
      {} as never,
      {} as never,
      auditService as unknown as AuditService,
    );

    await expect(
      service.toggleLike(99, post.id, { actorUserId: 99 }),
    ).resolves.toEqual({ liked: true, message: 'Post liked' });

    expect(auditService.record).toHaveBeenCalledWith(
      {
        userId: 8,
        action: UserAction.POST_LIKE,
        details: { outcome: 'success', postId: post.id },
        actorUserId: 99,
      },
      manager,
    );
  });
});
