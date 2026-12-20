import { pino, type DestinationStream, type Logger } from "pino";
import type { Env } from "../config/env.js";

/**
 * @param destinazione where the JSON lines go: stdout by default. The Supabase Edge Function passes
 * console.log, because its runtime collects only the console output.
 */
export function creaLogger(
  env: Pick<Env, "LOG_LEVEL" | "NODE_ENV">,
  destinazione?: DestinationStream,
): Logger {
  const opzioni = {
    level: env.LOG_LEVEL,
    ...(env.NODE_ENV === "development" && {
      transport: { target: "pino-pretty", options: { colorize: true } },
    }),
  };
  return destinazione ? pino(opzioni, destinazione) : pino(opzioni);
}
