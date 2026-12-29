import path from 'path';

export interface StackFrame {
  filePath: string;
  fileName: string;
  directory: string;
  line: number;
  column: number;
  functionName: string;
  className?: string;
  methodName?: string;
  moduleName: string;
}

const shouldSkipFrame = (filePath: string): boolean =>
  filePath.includes('node_modules') ||
  filePath.includes('node:internal') ||
  filePath.includes('node:');

const parseFunctionName = (
  rawFunctionName: string,
): Pick<StackFrame, 'functionName' | 'className' | 'methodName'> => {
  const dotIndex = rawFunctionName.lastIndexOf('.');
  if (dotIndex > 0 && dotIndex < rawFunctionName.length - 1) {
    return {
      functionName: rawFunctionName,
      className: rawFunctionName.slice(0, dotIndex),
      methodName: rawFunctionName.slice(dotIndex + 1),
    };
  }

  return { functionName: rawFunctionName };
};

const buildStackFrame = (
  filePath: string,
  line: number,
  column: number,
  rawFunctionName = '',
): StackFrame => {
  const parsedPath = path.parse(filePath);

  return {
    filePath,
    fileName: parsedPath.base,
    directory: parsedPath.dir,
    line,
    column,
    moduleName: parsedPath.name,
    ...parseFunctionName(rawFunctionName),
  };
};

const parseFrameLine = (line: string): StackFrame | null => {
  const withFunctionMatch = line.match(/^\s*at\s+(.+?)\s+\((.+):(\d+):(\d+)\)\s*$/);
  if (withFunctionMatch) {
    const [, rawFunctionName, filePath, lineNumber, columnNumber] = withFunctionMatch;
    if (shouldSkipFrame(filePath)) {
      return null;
    }

    return buildStackFrame(
      filePath,
      Number.parseInt(lineNumber, 10),
      Number.parseInt(columnNumber, 10),
      rawFunctionName,
    );
  }

  const pathOnlyMatch = line.match(/^\s*at\s+(.+):(\d+):(\d+)\s*$/);
  if (pathOnlyMatch) {
    const [, filePath, lineNumber, columnNumber] = pathOnlyMatch;
    if (shouldSkipFrame(filePath)) {
      return null;
    }

    return buildStackFrame(
      filePath,
      Number.parseInt(lineNumber, 10),
      Number.parseInt(columnNumber, 10),
    );
  }

  return null;
};

export const parseStackTrace = (error: Error | string | undefined): StackFrame | null => {
  if (error === undefined || error === '') {
    return null;
  }

  const stack = error instanceof Error ? error.stack ?? '' : error;
  if (!stack) {
    return null;
  }

  for (const line of stack.split('\n')) {
    const frame = parseFrameLine(line);
    if (frame) {
      return frame;
    }
  }

  return null;
};

export const getFileName = (frame: StackFrame): string => frame.fileName;

export const getLineNumber = (frame: StackFrame): number => frame.line;

export const getColumnNumber = (frame: StackFrame): number => frame.column;

export const getFunctionName = (frame: StackFrame): string => frame.functionName;

export const getModuleName = (frame: StackFrame): string => frame.moduleName;
