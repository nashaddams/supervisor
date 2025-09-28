import { Table } from "@cliffy/table";
import $, { type CommandBuilder } from "@david/dax";
import { green, yellow } from "@std/fmt/colors";
import { dirname } from "@std/path/dirname";
import { join } from "@std/path/join";
import { Config } from "./config.ts";

type Service = {
  name: string;
  exec: string;
  command: CommandBuilder;
  retries: number;
  maxRetries: number;
};

/**
 * A supervisor for managing executable services.
 */
export class Supervisor {
  #config: Config;
  #services: Service[] = [];

  /**
   * Create a {@link Supervisor} instance.
   *
   * @param {string} configPath Path to the supervisor config.
   */
  constructor(configPath: string = `${Deno.cwd()}/supervisor.yml`) {
    this.#config = new Config(configPath);

    this.#services = this.#config.services()
      .map(([name, { exec, maxRetries }]) => ({
        name,
        exec,
        command: $`${exec}`.cwd(dirname(this.#config.path()))
          .stdout("inheritPiped")
          .stderr("inheritPiped"),
        retries: 0,
        maxRetries: maxRetries ?? this.#config.defaultMaxRetries(),
      }));

    Deno.addSignalListener("SIGINT", () => this.stop());
  }

  async #isRunning(exec: string): Promise<number | undefined> {
    const ps = await $`ps -eww -o pid= -o command=`.lines();
    const pid = ps.find((p) => p.includes(Deno.cwd()) && p.includes(exec))
      ?.trim()?.split(" ")[0];
    return pid ? Number(pid) : undefined;
  }

  async #startService(service: Service): Promise<void> {
    const res = await service.command.noThrow().spawn();

    if (res.code === 130 || res.code === 0) {
      $.logLight(`[sv][${service.name}] Exited with code: ${res.code}`);
    } else if (res.code === 127) {
      $.logError(
        `[sv][${service.name}] Unable to start, executable not found:`,
        service.exec,
      );
      this.stop();
    } else {
      service.retries += 1;
      if (service.retries <= service.maxRetries) {
        $.logWarn(
          `[sv][${service.name}] Restarting (${service.retries}/${service.maxRetries})...`,
        );
        this.#startService(service);
      } else {
        $.logError(
          `[sv][${service.name}] Maximum retries (${service.maxRetries}) exceeded, stopping.`,
        );
        this.stop();
      }
    }
  }

  /**
   * Start the services.
   */
  start() {
    this.#services.map((service) => this.#startService(service));
  }

  /**
   * Stop the services.
   *
   * @param {Deno.Signal} signal Operating signal used for service termination.
   */
  async stop(signal: Deno.Signal = "SIGINT") {
    for (const [name, { exec }] of this.#config.services()) {
      const pid = await this.#isRunning(exec);

      if (pid) {
        try {
          Deno.kill(pid, signal);
          $.logLight(`[sv][${name}] Stopped.`);
        } catch (err) {
          if (!(err instanceof Deno.errors.NotFound)) {
            $.logError(`[sv][${name}] Error while stopping:`, err);
          }
        }
      }
    }
  }

  /**
   * Print the current status of the services.
   */
  async status() {
    const serviceStatus = await Promise.all(
      this.#config.services().map(async ([name, { exec }]) => {
        const status = await this.#isRunning(exec)
          ? green("running")
          : yellow("not running");
        return [name, status];
      }),
    );

    new Table()
      .header(["Service", "Status"])
      .body(serviceStatus)
      .border()
      .render();
  }

  /**
   * Compile standalone Deno executables.
   */
  async compile() {
    for (const [name, { compile }] of this.#config.services()) {
      if (compile) {
        $.log(`[sv][${name}] Compiling...`);

        const compileArgs = $.rawArg(
          `${compile.options || ""} ${compile.module}`.trim(),
        );

        if (compile.context) {
          await $`cd ${
            join(dirname(this.#config.path()), compile.context)
          } && deno compile ${compileArgs}`;
        } else {
          await $`cd ${
            dirname(this.#config.path())
          } && deno compile ${compileArgs}`;
        }
      } else {
        $.logLight(`[sv][${name}] Skipping compilation.`);
      }
    }
  }
}
