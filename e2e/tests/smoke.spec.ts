import { test, expect } from "@playwright/test"

test("home page mounts", async ({ page }) => {
	const response = await page.goto("/")
	expect(response?.ok()).toBeTruthy()
	await expect(page).toHaveTitle(/SplitTip/)
	await expect(page.locator("body")).toBeVisible()
})

test("Varial wallet connect and Testnet checkout are present", async ({
	page,
}) => {
	await page.goto("/")
	await expect(
		page.getByRole("button", { name: /connect wallet/i }),
	).toBeVisible()
	await expect(page.getByText("STELLAR TESTNET", { exact: true })).toBeVisible()
	await expect(
		page.getByRole("region", { name: "Split payment checkout" }),
	).toBeVisible()
})

test("live split preview updates as basis points change", async ({ page }) => {
	await page.goto("/")
	await expect(page.getByText("10,000", { exact: false }).first()).toBeVisible()
	await page.getByLabel("Recipient 1 share in basis points").fill("7999")
	await expect(page.getByText("1 bps remaining")).toBeVisible()
})
