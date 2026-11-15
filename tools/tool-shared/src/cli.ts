/** A Tool's command: how it reads its arguments and what it does with them. */
export type Command<Options> = {
  /** Printed, with exit code 2, when `parse` refuses the arguments. */
  usage: string;
  /** The options the arguments ask for, or `undefined` when they fit no use of the command. */
  parse: (args: string[]) => Options | undefined;
  /** Does the work and returns the exit code: 0 when it passes, 1 when it fails. */
  run: (options: Options) => number;
  /** Starts the line a thrown error prints, as `locale-keys: ` for a command an app runs. */
  errorPrefix?: string;
};

/** A `parse` for a command that takes no argument. */
export function noArguments(args: string[]): [] | undefined {
  return args.length === 0 ? [] : undefined;
}

/**
 * The exit code of `command` on `args`: 2 after its usage when `parse` refuses them, 1 after the
 * message when `run` throws, and otherwise what `run` returns.
 */
export function exitCodeOf<Options>(command: Command<Options>, args: string[]): number {
  try {
    const options = command.parse(args);
    if (options === undefined) {
      console.error(command.usage);
      return 2;
    }
    return command.run(options);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`${command.errorPrefix ?? ""}${message}`);
    return 1;
  }
}

/** Runs `command` on the process's arguments and sets its exit code. */
export function runCli<Options>(command: Command<Options>): void {
  process.exitCode = exitCodeOf(command, process.argv.slice(2));
}
