import { test, expect } from "@playwright/test"

test("SplitTip checkout visual", async ({ page }) => {
	await page.goto("/")
	await expect(
		page.getByRole("region", { name: "Split payment checkout" }),
	).toBeVisible()
	await expect(page.getByText("LIVE SPLIT")).toBeVisible()
	await expect(page).toHaveScreenshot("home.png", {
		fullPage: true,
		animations: "disabled",
	})
})
