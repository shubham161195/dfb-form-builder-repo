import { LoginHistoryResponseDTO } from '@application/dtos/login-history.dto';
import { LoginStatus } from '@application/databases/prisma/sqlite-enums';

const LOGIN_TIME = 1785229987;

function buildRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    userId: 12,
    loginTime: LOGIN_TIME,
    status: LoginStatus.SUCCESS,
    loginDevice: 'Docker-Test-Chrome/1.0',
    user: { id: 12, name: 'Admin User', email: 'admin@example.com' },
    ...overrides,
  } as any;
}

describe('LoginHistoryResponseDTO', () => {
  it('maps a record to snake_case API fields and lowercase status', () => {
    const dto = LoginHistoryResponseDTO.fromModel(buildRecord());

    expect(dto).toEqual({
      id: 1,
      user_id: 12,
      user_name: 'Admin User',
      login_time: '28-07-26 14:43:07',
      status: 'success',
      login_device: 'Docker-Test-Chrome/1.0',
    });
  });

  it('maps FAILED status to failed and null user fields when user is missing', () => {
    const dto = LoginHistoryResponseDTO.fromModel(
      buildRecord({
        userId: null,
        status: LoginStatus.FAILED,
        loginDevice: null,
        user: null,
      })
    );

    expect(dto.status).toBe('failed');
    expect(dto.user_id).toBeNull();
    expect(dto.user_name).toBeNull();
    expect(dto.login_device).toBeNull();
  });

  it('maps a list via fromModels', () => {
    const list = LoginHistoryResponseDTO.fromModels([
      buildRecord(),
      buildRecord({ id: 2, status: LoginStatus.FAILED, user: null, userId: null }),
    ]);

    expect(list).toHaveLength(2);
    expect(list[0].status).toBe('success');
    expect(list[1].status).toBe('failed');
    expect(list[1].id).toBe(2);
  });
});
