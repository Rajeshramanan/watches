import { test, expect } from '@playwright/test';

const SCRATCH = 'C:/Users/admin/.gemini/antigravity/brain/96d926eb-dbef-41e0-8377-f19adf822ccf/scratch/v3';

test('TIME DILATION — Hybrid Open-Heart Edition (TD-02 / TD-01) E2E & Visual QA', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(err.message));

  await page.goto('/');
  await expect(page.locator('.brand-title')).toHaveText('TIME / DILATION');
  await expect(page.locator('.overview-headline')).toHaveText('TIME, REENGINEERED.');

  // Option B (TD-02) is default selected architecture; no Option C tab exists
  const archSwitcher = page.locator('.arch-segmented');
  await expect(archSwitcher).toBeVisible();
  await expect(page.locator('.brand-code')).toHaveText('TD-02');
  await expect(page.getByRole('tab', { name: /C —/i })).toHaveCount(0);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${SCRATCH}/01-matte-stealth-front.png` });

  // Switch to Heritage Gold Open-Heart in Overview
  await page.getByRole('button', { name: 'Gold', exact: true }).click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SCRATCH}/02-heritage-gold-front.png` });
  await page.getByRole('button', { name: 'Stealth', exact: true }).click();
  await page.waitForTimeout(500);

  // Open Mechanical Heart macro focus & Dial Designer
  await page.getByRole('button', { name: 'Mechanical Heart', exact: true }).click();
  await page.waitForTimeout(1100);
  await expect(page.locator('.mechanical-heart-panel')).toBeVisible();
  await page.screenshot({ path: `${SCRATCH}/03-open-heart-macro.png` });

  // Test Follow the Power + Open-Heart Placement alpha preset, then close drawer cleanly
  await page.getByRole('button', { name: /Follow the Power/i }).click();
  await page.getByRole('button', { name: 'Right (0°)' }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Lower-Right (-22°)' }).click();
  await page.getByRole('button', { name: /Tracing Power/i }).click();
  await page.locator('.floating-mh-drawer').getByRole('button', { name: 'Close', exact: true }).click();
  await page.waitForTimeout(600);

  // Enter Assembly Lab (TD-02)
  await page.getByRole('button', { name: 'Assembly', exact: true }).click();
  await page.waitForTimeout(800);
  await expect(page.locator('.lab-explorer')).toContainText('Mechanical seconds transmission');

  // Rear Hybrid Mechanism
  await page.getByRole('button', { name: 'Rear', exact: true }).click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${SCRATCH}/04-hybrid-rear.png` });

  // Exploded Hybrid Assembly
  await page.getByRole('button', { name: 'Iso', exact: true }).click();
  await page.locator('.floating-sim-dock input[type="range"]').last().fill('0.75');
  await page.locator('.floating-sim-dock input[type="range"]').last().dispatchEvent('change');
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${SCRATCH}/05-hybrid-exploded.png` });

  // Reset explode & capture Cross-Section
  await page.locator('.floating-sim-dock input[type="range"]').last().fill('0');
  await page.selectOption('.floating-sim-dock select[aria-label="Rendering view mode"]', 'crossSection');
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SCRATCH}/06-hybrid-section.png` });
  await page.selectOption('.floating-sim-dock select[aria-label="Rendering view mode"]', 'cinematic');

  // Switch to Option A (TD-01) and verify
  await page.getByRole('tab', { name: /A — MECHANICAL/i }).click();
  await page.waitForTimeout(900);
  await expect(page.locator('.brand-code')).toHaveText('TD-01');
  await expect(page.locator('.lab-explorer')).toContainText('Elliptical Transmission');

  // Comparison Mode (Option A vs Option B)
  await page.getByRole('button', { name: /Compare/i }).first().click();
  await page.waitForTimeout(1000);
  await expect(page.locator('.compare-label-col')).toHaveCount(2);
  await page.screenshot({ path: `${SCRATCH}/07-compare-a-b.png` });
  await page.getByRole('button', { name: 'Exit Compare' }).click();

  // Verify Dynamics -> Mechanical Heart, Engineering -> Validation, Manufacturing
  await page.getByRole('button', { name: 'Dynamics', exact: true }).click();
  await page.getByRole('button', { name: 'Mechanical Heart Experience' }).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Engineering', exact: true }).click();
  await page.getByRole('button', { name: 'Validation Log' }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Manufacturing', exact: true }).click();
  await page.waitForTimeout(300);

  // Switch back to B for mobile overview screenshot
  await page.getByRole('tab', { name: /B — HYBRID/i }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SCRATCH}/08-mobile-overview.png` });

  expect(consoleErrors).toEqual([]);
});
