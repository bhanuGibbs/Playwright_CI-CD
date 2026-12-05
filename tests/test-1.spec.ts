import { test, expect, chromium,type Page } from '@playwright/test';




test('test', async ({ page }) => {
  // const browser = await chromium.launch();
  // const context = await browser.newContext();
  // const page = await context.newPage();
  await page.goto('https://keelbill.in/landing');
  await expect(page).toHaveTitle('KeelBill — Billing, Inventory & Sales Management Software');
  await page.getByRole('link',{name: 'Get started'}).click();
  await logindetails(page);
  //verify the login successful mesage
  await expect(page.getByText('Logged in successfully')).toBeVisible();
  await expect(page.getByText('Logged in successfully')).toHaveText('Logged in successfully'); 
  console.log("login successfully");
  console.log("cicd");
  await totalinvoicegenetated(page);
  await page.getByText('Create document').click();
  //await page.getByLabel('Customer Name').fill('bhanuPrakash');
  await page.locator('[name="customer.name"]').fill('bhanuPrakash');
  await page.locator('[name="customer.companyName"]').fill('keelab solution');
  const statedrop = await page.locator('select').nth(1);
  console.log(statedrop.count());
  await statedrop.selectOption('Andhra Pradesh');
  await page.locator('[name="customer.pincode"]').fill('535145');
  await page.getByText('Add Item').click();
  await page.locator('[name="items.0.itemName"]').fill('biscuts');
  await page.locator('[name="items.0.description"]').fill('Britanya-biscuts');
  const quantity = await page.locator('[name="items.0.quantity"]');
  await quantity.clear();
  await quantity.fill('12');
  await page.locator('[name="items.0.rate"]').fill("218");
  await page.getByRole('button',{name:'Download Quotation'}).click();
  await logout(page);
  await page.close();
});

async function logindetails(page:Page) {
  //promise all 
  await Promise.all([
  await page.getByRole('textbox', { name: 'Username' }).fill('bhanuprakash'),
  await page.getByRole('textbox', { name: 'Password Show password' }).fill('Kbprakash@78935')]);

  await page.getByRole('button', { name: 'Sign in' }).click();
} 
async function logout(page:Page){
  //promise all
  const profilebutton = page.locator('button').filter({has:page.locator('span').getByText('B',{exact:true})});
  await profilebutton.click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  console.log("log out successfully");
} 
async function totalinvoicegenetated(page:Page){
const invoces =  await page.getByText("Invoices issued",{exact:true}).textContent();
const invNumber =  page.locator('//span[text()="Invoices issued"]/parent::div/following-sibling::p[1]');
//includes is case sensitive
console.assert(invoces?.includes('Invoice'));
const invoiceCount = await invNumber.innerText();
//innertest to visiable text 
 console.log('total invoices generated :'+await  invNumber.innerText());
}




