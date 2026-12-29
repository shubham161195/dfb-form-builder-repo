import {
  parseStackTrace,
  getFileName,
  getLineNumber,
  getColumnNumber,
  getFunctionName,
  getModuleName,
} from '@application/utils/stackTrace.util';

describe('parseStackTrace', () => {
  it('parses a V8 frame with function name', () => {
    const stack = `Error: boom
    at createUser (D:\\proj\\src\\modules\\user\\services\\user.service.ts:148:22)
    at processTicksAndRejections (node:internal/process/task_queues:95:5)`;
    const frame = parseStackTrace(stack);
    expect(frame).not.toBeNull();
    expect(getFileName(frame!)).toBe('user.service.ts');
    expect(getLineNumber(frame!)).toBe(148);
    expect(getColumnNumber(frame!)).toBe(22);
    expect(getFunctionName(frame!)).toBe('createUser');
    expect(frame!.directory.replace(/\\/g, '/')).toContain('modules/user/services');
    expect(getModuleName(frame!)).toBe('user.service');
  });

  it('skips node_modules and prefers first app frame', () => {
    const stack = `Error: x
    at Object.<anonymous> (/app/node_modules/express/lib/router/layer.js:95:5)
    at handle (D:\\proj\\src\\application\\services\\user.service.ts:10:5)`;
    const frame = parseStackTrace(stack);
    expect(getFileName(frame!)).toBe('user.service.ts');
    expect(getFunctionName(frame!)).toBe('handle');
  });

  it('parses Class.method frames', () => {
    const stack = `TypeError: fail
    at UserService.create (src/application/services/user.service.ts:42:11)`;
    const frame = parseStackTrace(stack);
    expect(frame!.className).toBe('UserService');
    expect(frame!.methodName).toBe('create');
    expect(getFunctionName(frame!)).toBe('UserService.create');
  });

  it('returns null for empty stack', () => {
    expect(parseStackTrace(undefined)).toBeNull();
    expect(parseStackTrace('')).toBeNull();
  });
});
