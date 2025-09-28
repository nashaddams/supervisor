let count = 4;

while (count > 0) {
  console.log("[argon] Hi!");
  await new Promise((r) => setTimeout(r, 1_000));
  count--;

  // Enable to showcase service restarts
  // throw new Error();
}
