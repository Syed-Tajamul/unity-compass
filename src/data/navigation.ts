import { serviceLinks } from './practices';
import { companyInfo } from './company';

export interface NavItem {
  name: string;
  href: string;
  description?: string;
  badge?: string;
  children?: NavItem[];
}

export const navigationLinks: NavItem[] = [
  { name: 'Home', href: '/' },
  {
    name: 'Services',
    href: '/#services',
    children: serviceLinks,
  },
  { name: 'About Us', href: '/about-us' },
  {
    name: 'Resources',
    href: '/blog',
    children: [
      {
        name: 'Insights & Blog',
        href: '/blog',
        description: 'Federal contracting trends, capture strategies, and compliance best practices.',
      },
      {
        name: 'Capability Statement (PDF)',
        href: companyInfo.capabilityPdf,
        description: 'Official corporate capabilities, NAICS codes, past performance, and contract vehicles.',
        badge: 'PDF',
      },
    ],
  },
  { name: 'Careers', href: '/career' },
  { name: 'Contact Us', href: '/contact' },
];

export const footerLinks = {
  services: serviceLinks,
  company: [
    { name: 'About Us', href: '/about-us' },
    { name: 'Capability Statement (PDF)', href: companyInfo.capabilityPdf },
    { name: 'Careers & Job Board', href: '/career' },
    { name: 'Insights & Blog', href: '/blog' },
    { name: 'Contact Us', href: '/contact' },
    { name: 'Privacy Policy', href: '/privacy-policy' },
  ],
  legal: [
    { name: 'Privacy Policy', href: '/privacy-policy' },
    { name: 'Terms of Service', href: '/privacy-policy' },
  ],
};

