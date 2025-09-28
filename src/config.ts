import $ from "@david/dax";
import { parse } from "@std/yaml";
import * as z from "@zod/zod/v4-mini";
import { type SupervisorConfig, SupervisorConfigSchema } from "./schema.ts";

/**
 * @internal
 */
export class Config {
  #path: string;
  #config: SupervisorConfig;
  #defaultMaxRetries: number = 5;

  constructor(path: string) {
    this.#path = path;

    const rawConfig = parse(Deno.readTextFileSync(this.#path));

    try {
      this.#config = SupervisorConfigSchema.parse(rawConfig);
    } catch (error) {
      if (error instanceof z.core.$ZodError) {
        for (const issue of error.issues) {
          $.logWarn(issue.code, issue.message, issue.path);
        }
      }

      throw new Error("Invalid supervisor config.");
    }
  }

  path() {
    return this.#path;
  }

  services() {
    return Object.entries(this.#config.services);
  }

  defaultMaxRetries() {
    return this.#defaultMaxRetries;
  }
}
