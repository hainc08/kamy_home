// Chọn mẫu vải ở một dòng bán bằng khung chọn (CR-040).
/** @param {import('playwright').Locator} ln dòng bán (.ln) @param {string} id mẫu vải */
export async function pickFab(ln, id) {
  await ln.locator('[data-k="fab"]').click();
  await ln.page().locator(`#sh2 [data-pf="${id}"]`).click();
}
