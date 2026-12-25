export default async function speedTypeScenario(a, b) {
  await a.getByRole("button", { name: "Start 30-second race" }).click();
  const phrase = await a.locator(".race-card h2").innerText();
  await a.getByLabel("Type the race phrase").fill(phrase);
  await b.waitForTimeout(2_500);
}
