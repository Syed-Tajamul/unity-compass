import content from './federalServices.json';

export const practices = [
  ...content,
  {
    slug: 'customized-support-services',
    name: 'Customized Support Services',
    summary: 'Tailored GovCon capture, grant writing, compliance advisory, and digital modernization services built around your organizational objectives.',
    link: 'Explore Customized Support',
    image: '/images/services/customized-support.jpg',
  },
].map(service => ({ ...service, href: '/' + service.slug + '/' }));

export const serviceLinks = practices.map(({ name, href, summary }) => ({
  name, href, description: summary,
}));

export function serviceContent(slug: string) {
  const service = content.find(item => item.slug === slug);
  if (!service) throw new Error('Missing service content for ' + slug);
  return service;
}
