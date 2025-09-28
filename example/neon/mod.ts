while (true) {
  console.log("[neon] Hello there!");
  await new Promise((r) => setTimeout(r, 3_000));
}
