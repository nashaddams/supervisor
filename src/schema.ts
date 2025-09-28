import * as z from "@zod/zod/v4-mini";

/**
 * @internal
 */
export const SupervisorConfigSchema = z.object({
  services: z.record(
    z.string(),
    z.object({
      exec: z.string(),
      maxRetries: z.optional(z.number()),
      compile: z.optional(z.object({
        context: z.string(),
        module: z.string(),
        options: z.optional(z.string()),
      })),
    }),
  ),
});

/**
 * @internal
 */
export type SupervisorConfig = z.infer<typeof SupervisorConfigSchema>;

if (import.meta.main) {
  Deno.writeTextFileSync(
    `${Deno.cwd()}/schema.json`,
    JSON.stringify(z.toJSONSchema(SupervisorConfigSchema), null, 2),
  );
}
