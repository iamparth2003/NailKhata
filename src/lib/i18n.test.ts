import { describe, expect, it } from 'vitest';
import {
  getAssetCategoryLabel,
  getAssetStatusLabel,
  getBillingTypeLabel,
  getEntryTypeLabel,
  getExpenseCategoryLabel,
  getPartyTypeLabel,
  getPaymentModeLabel,
  getPaymentStatusLabel,
  TRANSLATIONS,
  translate,
  type TranslationKey,
} from './i18n';

describe('multi-language i18n coverage', () => {
  it('has non-empty Hindi and Gujarati translations for every English key', () => {
    const keys = Object.keys(TRANSLATIONS.en) as TranslationKey[];
    expect(keys.length).toBeGreaterThan(50);
    for (const key of keys) {
      expect(translate('en', key).trim().length).toBeGreaterThan(0);
      expect(translate('hi', key).trim().length).toBeGreaterThan(0);
      expect(translate('gu', key).trim().length).toBeGreaterThan(0);
    }
  });

  it('provides localized labels for domain enums in EN, HI, and GU', () => {
    for (const lang of ['en', 'hi', 'gu'] as const) {
      expect(getPartyTypeLabel(lang, 'BUYER')).toBeTruthy();
      expect(getEntryTypeLabel(lang, 'SALE_CREDIT')).toBeTruthy();
      expect(getAssetStatusLabel(lang, 'ACTIVE')).toBeTruthy();
      expect(getAssetCategoryLabel(lang, 'NAIL_MACHINE')).toBeTruthy();
      expect(getPaymentStatusLabel(lang, 'PARTIAL')).toBeTruthy();
      expect(getBillingTypeLabel(lang, 'WITH_GST')).toBeTruthy();
      expect(getExpenseCategoryLabel(lang, 'ELECTRICITY')).toBeTruthy();
      expect(getPaymentModeLabel(lang, 'CASH')).toBeTruthy();
    }
  });
});
