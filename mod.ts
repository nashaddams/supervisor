import { Command } from "@cliffy/command";
import { bold, green } from "@std/fmt/colors";
import { Supervisor } from "./src/supervisor.ts";
import denoJson from "./deno.json" with { type: "json" };

if (import.meta.main) {
  await new Command()
    .description("A supervisor for managing executable services.")
    .version(denoJson.version)
    .versionOption(
      "-v, --version",
      "Print version.",
      function (this: Command) {
        console.info(this.getVersion());
      },
    )
    .globalOption(
      "-c, --config <config:file>",
      `The supervisor config file.\n${bold("Default:")} ${
        green(`${Deno.cwd()}/supervisor.yml`)
      }`,
    )
    .example(
      "supervisor.yml",
      "services:\n  service-1:\n    exec: relative/path/to/exec\n  service-2:\n    exec: relative/path/to/exec",
    )
    .command("start", "Start the services.")
    .action(({ config }) => new Supervisor(config).start())
    .command("stop", "Stop the services.")
    .action(({ config }) => new Supervisor(config).stop())
    .command("status", "Print the current status of the services.")
    .action(({ config }) => new Supervisor(config).status())
    .command("compile", "Compile standalone Deno executables.")
    .action(({ config }) => new Supervisor(config).compile())
    .parse(Deno.args);
}

export { Supervisor };
