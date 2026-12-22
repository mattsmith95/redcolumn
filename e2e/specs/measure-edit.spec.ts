import { expect, test, type App } from '../support/app.ts';
import { PLAN, type Pt } from '../support/driver.ts';

// Double-clicking a measurement asks for the value it should read and resizes it to match, from its
// first point (#787). plan.pdf is calibrated at 100 pt = 10 ft; every expected value is worked out
// from the geometry by hand.
const r = PLAN.room;
const room: Pt[] = [
  [r.x, r.y],
  [r.x + r.w, r.y],
  [r.x + r.w, r.y + r.h],
  [r.x, r.y + r.h],
  [r.x, r.y],
];

test.describe('Edit Measurement (double-click)', () => {
  test.beforeEach(async ({ app }) => {
    await app.open('plan.pdf');
    await app.calibrate();
  });

  const dialog = (app: App) => app.page.getByRole('dialog', { name: 'Edit Measurement' });

  async function edit(app: App, at: Pt, typed: string) {
    await app.tool('select');
    const c = await app.at(at);
    await app.page.mouse.dblclick(c.x, c.y);
    const box = dialog(app).getByRole('textbox');
    await expect(box).toBeVisible();
    await box.fill(typed);
    await box.press('Enter');
  }

  test('a length is set to the value typed, from its first point, and undo puts it back', async ({ app }) => {
    await app.tool('length');
    await app.clicks([
      [300, 450],
      [500, 450],
    ]);
    expect((await app.markups())[0]!.measurement).toBe(`20'-0"`);
    await edit(app, [400, 450], `25'`);
    await expect(dialog(app)).toBeHidden();
    // 20 ft to 25 ft is 1.25 times: 200 pt becomes 250 pt, so the end moves from x 500 to 550.
    await expect.poll(async () => (await app.markups())[0]!.measurement).toBe(`25'-0"`);
    const [m] = (await app.raw()) as { points: Pt[] }[];
    expect(m!.points[0]![0]).toBeCloseTo(300, 6);
    expect(m!.points[0]![1]).toBeCloseTo(450, 6);
    expect(m!.points[1]![0]).toBeCloseTo(550, 6);
    expect(m!.points[1]![1]).toBeCloseTo(450, 6);
    await app.cmd('edit.undo');
    expect((await app.markups())[0]!.measurement).toBe(`20'-0"`);
  });

  test('a length can be typed in another unit', async ({ app }) => {
    await app.tool('length');
    await app.clicks([
      [300, 450],
      [500, 450],
    ]);
    // 7620 mm / 304.8 mm per foot = 25 ft.
    await edit(app, [400, 450], '7620mm');
    await expect.poll(async () => (await app.markups())[0]!.measurement).toBe(`25'-0"`);
  });

  test('an area is resized in plan to read the value typed', async ({ app }) => {
    await app.tool('area');
    await app.clicks(room);
    expect((await app.markups())[0]!.measurement).toBe('200.00 sf');
    // 800 sf is 4 times 200 sf, so each side doubles from the first corner: 40 ft x 20 ft.
    await edit(app, [r.x + r.w / 2, r.y], '800');
    await expect.poll(async () => (await app.markups())[0]!.measurement).toBe('800.00 sf');
    const [m] = (await app.raw()) as { points: Pt[] }[];
    expect(m!.points[2]![0]).toBeCloseTo(r.x + 2 * r.w, 6);
    expect(m!.points[2]![1]).toBeCloseTo(r.y + 2 * r.h, 6);
  });

  test('a value that is not above zero asks again, and cancelling leaves the measurement as it was', async ({ app }) => {
    await app.tool('length');
    await app.clicks([
      [300, 450],
      [500, 450],
    ]);
    await edit(app, [400, 450], 'abc');
    await expect(dialog(app)).toContainText('Enter a number greater than zero.');
    await expect(dialog(app).getByRole('textbox')).toHaveValue('abc');
    await app.page.keyboard.press('Escape');
    await expect(dialog(app)).toBeHidden();
    expect((await app.markups())[0]!.measurement).toBe(`20'-0"`);
  });
});
