import { UserAction, UserRole } from '@galaux/core-types';
import { AuditService } from '../../audit/audit.service';
import { CommentsEntity } from '../../typeorm/entities/Comments.entity';
import { PostsEntity } from '../../typeorm/entities/Posts.entity';
import { UsersEntity } from '../../typeorm/entities/Users.entity';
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
});
