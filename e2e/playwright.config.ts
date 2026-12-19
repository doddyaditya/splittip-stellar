import { defineConfig, devices } from "@playwright/test"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"

const appDir = resolve(fileURLToPath(new URL("../app", import.meta.url)))
const port = 5180

export default defineConfig({
	testDir: "./tests",
	reporter: "list",
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	projects: [
		{
			name: "app",
			use: {
				...devices["Desktop Chrome"],
				baseURL: `http://localhost:${port}`,
			},
		},
	],
	webServer: {
		command: `npx vite --port ${port} --strictPort`,
		cwd: appDir,
		url: `http://localhost:${port}`,
		reuseExistingServer: !process.env.CI,
		timeout: 120_000,
	},
})
