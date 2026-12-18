import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const root = process.env.DAMEDAST_TEST_URL || "http://127.0.0.1:5000";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "fa-IR" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/api/market**", route => route.fulfill({ json: { quotes: [], instruments: [] } }));
  const state = () => page.evaluate(async () => {
    const { loadSpace } = await import("/store.js");
    const { materialize } = await import("/finance.js");
    return materialize(await loadSpace("guest")).filter(row => !row.deleted);
  });
  const closeEditor = () => page.locator("#editor").waitFor({ state: "hidden" });
  const submitEditor = async () => {
    await page.locator("#save-button").click();
    await closeEditor();
  };
  const editor = page.locator("#editor");

  await page.goto(root + "/dastpor?lang=fa");
  await page.locator(".product-grid").waitFor();
  const quick = async name => {
    await page.locator('[data-product-action="finance-quick"]').click();
    await page.locator(`[data-quick-finance="${name}"]`).click();
    await editor.waitFor();
  };
  for (const [name, balance] of [["روزمره", "10000"], ["پس‌انداز", "25000"]]) {
    await quick("account");
    await editor.locator('[name="name"]').fill(name);
    await editor.locator('[name="openingBalance"]').fill(balance);
    await submitEditor();
  }
  const accounts = (await state()).filter(row => row.kind === "account");
  assert.equal(accounts.length, 2);
  for (const [type, amount] of [["income", "7000"], ["expense", "800"], ["transfer", "1250"]]) {
    await quick(type);
    await editor.locator('[name="amount"]').fill(amount);
    await editor.locator('[name="accountId"]').selectOption(accounts[0].id);
    if (type === "transfer") await editor.locator('[name="destinationId"]').selectOption(accounts[1].id);
    await submitEditor();
  }
  const rows = await state();
  const transactions = rows.filter(row => row.kind === "transaction");
  assert.deepEqual(transactions.map(row => row.data.type), ["income", "expense", "transfer"]);
  assert.equal(transactions[2].data.destinationId, accounts[1].id);

  await quick("installment");
  await editor.locator('[name="title"]').fill("قسط آزمایشی");
  await editor.locator('[name="amount"]').fill("900");
  await submitEditor();
  assert.ok((await state()).find(row => row.kind === "installment" && row.data.title === "قسط آزمایشی"));

  await page.goto(root + "/sarosamoon");
  await page.locator(".product-grid").waitFor();
  await page.locator('.workspace-toolbar [data-product-action="task"]').click();
  const calendar = page.locator("#calendar-dialog");
  await calendar.locator('[name="title"]').fill("پیگیری قرارداد");
  await calendar.locator(".editor-more summary").click();
  await calendar.locator('[name="priority"]').selectOption("high");
  await calendar.locator('[name="subtasks"]').fill("مرور سند\nارسال نسخه");
  await calendar.locator('[type="submit"]').click();
  await calendar.waitFor({ state: "hidden" });
  const task = (await state()).find(row => row.kind === "calendarEvent" && row.data.title === "پیگیری قرارداد");
  assert.equal(task.data.task.priority, "high");
  assert.equal(task.data.task.subtasks.length, 2);

  await page.goto(root + "/#bookmarks");
  await page.locator("#mobile-add").click();
  await page.locator('#page-toolbar-actions [data-page-command="add"]').click();
  await editor.locator('[name="title"]').fill("مقاله .NET");
  await editor.locator('[name="url"]').fill("https://dot.net/");
  await submitEditor();
  await page.locator(".bookmark-card").filter({ hasText: "مقاله .NET" }).waitFor();
  await page.goto(root + "/");
  await page.locator('[data-platform-search] [name="query"]').fill(".NET");
  await page.locator('[data-platform-search] [type="submit"], [data-platform-search] button').click();
  await page.locator(".workspace-search-result").filter({ hasText: "مقاله .NET" }).waitFor();
  assert.equal(await page.locator(".workspace-search-result").filter({ hasText: "پیگیری قرارداد" }).count(), 0);

  await page.goto(root + "/sarzaboon");
  await page.locator('[data-product-action="word"]').click();
  const quickWord = page.locator("[data-language-quick]");
  await quickWord.locator('[name="term"]').fill("calendar");
  await quickWord.locator('[name="meaning"]').fill("تقویم");
  await quickWord.getByRole("button", { name: "ذخیره" }).click();
  await page.locator("#platform-dialog").waitFor({ state: "hidden" });
  await page.goto(root + "/sarzaboon#flashcards");
  await page.getByRole("heading", { name: "calendar", exact: true }).waitFor();
  await page.getByRole("button", { name: "نمایش معنی" }).click();
  await page.locator(".flashcard").getByText("تقویم", { exact: true }).waitFor();
  await page.getByRole("button", { name: "بلد بودم" }).click();
  await page.getByText("لغتی برای مرور باقی نمانده است.").waitFor();
  assert.ok((await state()).some(row => row.kind === "languageReview"));

  assert.deepEqual(errors, []);
  console.log("Financial quick entry, owned transfer, installment, task details, bookmark search and vocabulary review passed.");
} finally {
  await browser.close();
}
