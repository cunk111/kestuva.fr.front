import { expect, test } from "@playwright/test"

test("the Landing page has the title Kestuv'Island (AC1.5)", async ({
	page,
}) => {
	await page.goto("/")

	await expect(page).toHaveTitle("Kestuv'Island")
})
