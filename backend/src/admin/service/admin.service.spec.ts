import { UserAction } from '@galaux/core-types';
import { AdminService } from './admin.service';

describe('AdminService audit logs', () => {
  it('filters audit logs and applies pagination in descending order', async () => {
    const findAndCount = jest.fn().mockResolvedValue([[], 0]);
    const service = new AdminService(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      { findAndCount } as never,
    );

    await expect(
      service.findAuditLogs(2, 20, UserAction.LOGIN, 42),
    ).resolves.toEqual({
      data: [],
      total: 0,
      page: 2,
      limit: 20,
    });

    expect(findAndCount).toHaveBeenCalledWith({
      where: { action: UserAction.LOGIN, userId: 42 },
      relations: { user: true },
      skip: 20,
      take: 20,
      order: { createdAt: 'DESC', id: 'DESC' },
    });
  });
});
