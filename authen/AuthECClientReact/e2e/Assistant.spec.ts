import { expect, test } from "@playwright/test";
import { mockApi, openAs } from "./Aecu_MockApi.ts";

test("the assistant joins the streamed parts and says when the model is offline", async ({ page }) => {
  const arrParts = ["You have ", "2 documents."];
  await mockApi(page, "User", {
    stream_chat: () => ({
      contentType: "text/event-stream",
      body:
        arrParts
          .map((strText) => `data: ${JSON.stringify({ strSource: "rules", strText })}\n\n`)
          .join("") + "data: [DONE]\n\n",
    }),
  });
  await openAs(page, "User", "/assistant");
  await page.getByRole("button", { name: "How many documents do I have?" }).click();

  await expect(page.getByText("You have 2 documents.")).toBeVisible();
  await expect(page.getByText("The language model is offline.")).toBeVisible();
});
