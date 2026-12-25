// No external telemetry. Runs the tool and returns its result.
export async function runWebMCPTool<T>(_name: string, operation: () => T | Promise<T>): Promise<T> {
  return operation();
}
