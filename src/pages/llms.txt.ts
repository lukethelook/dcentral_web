import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import seo from '../content/site/seo.json';
import contact from '../content/site/contact.json';
import leistungen from '../content/site/leistungen.json';
import { llmsTxt, type LlmsCase, type LlmsFilm, type LlmsService } from '../lib/llms';

export const prerender = true;

export const GET: APIRoute = async () => {
  const [cases, films] = await Promise.all([getCollection('cases'), getCollection('films')]);
  const services = leistungen.services as { title: string; slug: string; seoDescription?: string; body: string; items?: string[] }[];
  const body = llmsTxt({
    origin: 'https://www.dcentral.at',
    name: seo.business.name,
    legalName: seo.business.legalName,
    street: seo.business.street,
    postalCode: seo.business.postalCode,
    city: seo.business.city,
    email: contact.email,
    phone: contact.phone,
    areaServed: seo.business.areaServed,
    services: services.filter((service) => service.slug).map((service): LlmsService => ({
      title: service.title,
      slug: service.slug,
      description: service.seoDescription || service.body,
      items: service.items,
    })),
    cases: cases.map((entry): LlmsCase => ({
      id: entry.id,
      title: entry.data.title,
      client: entry.data.client,
      year: entry.data.year,
      summary: entry.data.summary,
      body: entry.data.body,
      disciplines: [entry.data.discipline, ...entry.data.also],
      hidden: entry.data.hidden,
      study: entry.data.status === 'study',
    })),
    films: films.filter((film) => !film.data.hidden).map((film): LlmsFilm => ({
      title: film.data.title,
      client: film.data.client,
      year: film.data.year,
      duration: film.data.duration,
      category: film.data.category,
      caseId: film.data.case,
    })),
  });
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
