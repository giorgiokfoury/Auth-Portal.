// Phone validation + E.164 formatting using libphonenumber-js.
// Backend is the source of truth for phone validity.

const { parsePhoneNumberFromString, getCountryCallingCode } = require('libphonenumber-js');

// Supported countries. ISO code is what libphonenumber-js needs for validation.
// `name` and `dialCode` are stored/displayed for convenience.
const COUNTRIES = [
  { iso: 'LB', name: 'Lebanon', dialCode: '+961' },
  { iso: 'US', name: 'United States', dialCode: '+1' },
  { iso: 'FR', name: 'France', dialCode: '+33' },
  { iso: 'AE', name: 'United Arab Emirates', dialCode: '+971' },
  { iso: 'SA', name: 'Saudi Arabia', dialCode: '+966' },
  { iso: 'QA', name: 'Qatar', dialCode: '+974' },
  { iso: 'KW', name: 'Kuwait', dialCode: '+965' },
  { iso: 'GB', name: 'United Kingdom', dialCode: '+44' },
  { iso: 'CA', name: 'Canada', dialCode: '+1' },
  { iso: 'DE', name: 'Germany', dialCode: '+49' },
  { iso: 'TR', name: 'Turkey', dialCode: '+90' },
  { iso: 'JO', name: 'Jordan', dialCode: '+962' },
  { iso: 'EG', name: 'Egypt', dialCode: '+20' },
];

const COUNTRY_BY_ISO = COUNTRIES.reduce((map, c) => {
  map[c.iso] = c;
  return map;
}, {});

/**
 * Validate and format a phone number for a selected country.
 * @param {string} country - ISO country code (e.g. "LB") OR country name.
 * @param {string} countryCode - dial code (e.g. "+961"); informational.
 * @param {string} phoneNumber - the local/national number as typed.
 * @returns {{ valid: boolean, error?: string, e164?: string, country?: object }}
 */
function validateAndFormatPhone(country, countryCode, phoneNumber) {
  // Resolve country (accept ISO code or full name)
  let resolved = COUNTRY_BY_ISO[String(country || '').trim().toUpperCase()];
  if (!resolved) {
    const byName = COUNTRIES.find(
      (c) => c.name.toLowerCase() === String(country || '').trim().toLowerCase()
    );
    resolved = byName;
  }
  if (!resolved) {
    return { valid: false, error: 'Please select a valid country' };
  }

  const raw = String(phoneNumber || '').trim();
  if (!raw) {
    return { valid: false, error: 'Phone number is required' };
  }

  // Phone number must not contain letters.
  if (/[A-Za-z]/.test(raw)) {
    return { valid: false, error: 'Phone number must not contain letters' };
  }

  // Remove spaces/dashes/parentheses safely; keep leading + if present.
  const cleaned = raw.replace(/[\s\-().]/g, '');

  // Allow only digits and an optional leading +
  if (!/^\+?[0-9]+$/.test(cleaned)) {
    return { valid: false, error: 'Phone number contains invalid characters' };
  }

  // Parse using the resolved ISO country as default region.
  const parsed = parsePhoneNumberFromString(cleaned, resolved.iso);
  if (!parsed || !parsed.isValid()) {
    return { valid: false, error: `Phone number is not valid for ${resolved.name}` };
  }

  // Ensure the number actually belongs to the selected country.
  if (parsed.country && parsed.country !== resolved.iso) {
    return {
      valid: false,
      error: `Phone number does not match selected country (${resolved.name})`,
    };
  }

  return {
    valid: true,
    e164: parsed.number, // E.164 format, e.g. +96170123456
    country: resolved,
  };
}

module.exports = { validateAndFormatPhone, COUNTRIES, COUNTRY_BY_ISO, getCountryCallingCode };
