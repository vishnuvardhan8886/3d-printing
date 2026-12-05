/**
 * Central Brand Configuration for VIFORGE 3D
 * All storefront, navigation, metadata, invoice and notification templates
 * reference this configuration for cohesive brand identity.
 */

export const BRAND_CONFIG = {
  name: 'VIFORGE 3D',
  shortName: 'VIFORGE',
  legalNameDraft: 'VIFORGE 3D Studio (Draft / Pending Owner Review)',
  tagline: 'Turning Ideas Into Reality.',
  taglineSecondary: 'Modern, premium, creative 3D printing and digital manufacturing.',
  description:
    'Discover thoughtfully designed 3D-printed products or bring your own ideas to life with custom 3D printing.',
  longDescription:
    'VIFORGE 3D is a modern digital manufacturing studio providing high-precision 3D printing, rapid prototyping, and curated functional design products engineered for everyday living.',
  
  // Previous brand references for backward compatibility migration
  legacyBrandName: 'FORMORA 3D',
  legacyShortName: 'FORMORA',
  
  // Contact & Support
  supportEmail: 'support@viforge3d.com',
  salesEmail: 'sales@viforge3d.com',
  privacyEmail: 'privacy@viforge3d.com',
  phone: '+91 80 4123 4567',
  
  // Physical Studio & Pickup Location (Bangalore hub)
  studio: {
    name: 'VIFORGE 3D Studio',
    line1: '12th Main Road, HAL 2nd Stage, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560038',
    country: 'India',
    pickupHours: 'Mon – Sat: 10:00 AM – 7:00 PM IST',
  },
  
  // Online & Social Presence
  domain: 'viforge3d.com',
  websiteUrl: 'https://viforge3d.com',
  social: {
    instagram: 'https://instagram.com/viforge3d',
    twitter: 'https://twitter.com/viforge3d',
    linkedin: 'https://linkedin.com/company/viforge3d',
    github: 'https://github.com/viforge3d',
  },

  // Color identity tokens (consistent with modern premium light theme)
  colors: {
    primary: '#253047',     // Slate charcoal navy
    primaryAccent: '#3b82f6', // Electric precision blue
    secondaryAccent: '#8BB8E8', // Soft aerospace blue
    surface: '#FFFFFF',
    background: '#FAFBFD',
  },
} as const;

export type BrandConfig = typeof BRAND_CONFIG;
