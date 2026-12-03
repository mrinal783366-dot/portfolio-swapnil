import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  blogCategories,
  categories,
  experiences,
  profiles,
  skills,
  socialAccounts,
  websiteSettings,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const [{ value: profileCount }] = await db
        .select({ value: count() })
        .from(profiles);

      if (Number(profileCount) > 0) {
        return;
      }

      // 1. Primary Developer Profile (fully editable from /admin/profile)
      await db.insert(profiles).values({
        isPrimary: true,
        fullName: 'Swapnil Biswas',
        displayName: 'Swapnil Biswas',
        avatarUrl: '/assets/aistudio/1796146964713_b24d18a7.jpg',
        professionalTitle: 'Full-Stack Engineer & Independent App Creator',
        shortIntro:
          'Architecting thoughtful software tools and modern digital experiences.',
        bio: `I design and engineer focused software products across desktop, web, and mobile platforms.\n\nEverything in this portfolio—from application releases, upcoming builds, notices, and download links to social channels—is managed directly from the integrated admin panel.`,
        location: 'Jhenidah, Bangladesh',
        contactEmail: 'swapnilbiswas282@gmail.com',
        whatsappUrl: '',
        interests: [
          'Human-Centered AI Interfaces',
          'Local-First Software Architecture',
          'Developer Ergonomics',
          'Minimalist Design Systems',
        ],
        futureGoals:
          'Building calm, fast, privacy-respecting applications and digital tools.',
      });

      // 2. Website Settings
      const defaultSettings = [
        { settingKey: 'site_name', settingValue: 'Swapnil Biswas' },
        { settingKey: 'hero_title', settingValue: 'Building Ideas Into Reality.' },
        { settingKey: 'hero_subtitle', settingValue: '' },
        { settingKey: 'announcement_banner', settingValue: '' },
        {
          settingKey: 'footer_tagline',
          settingValue:
            'Independent developer crafting fast, minimalist applications across web, desktop, and mobile.',
        },
        {
          settingKey: 'seo_default_title',
          settingValue: 'Swapnil Biswas — Developer Portfolio & Apps',
        },
        {
          settingKey: 'seo_default_description',
          settingValue:
            'Explore applications, upcoming releases, notices, development updates, and social channels by Swapnil Biswas.',
        },
        { settingKey: 'site_notices', settingValue: '[]' },
      ];
      await db
        .insert(websiteSettings)
        .values(defaultSettings)
        .onConflictDoNothing();

      // 3. App Categories
      await db.insert(categories).values([
        {
          name: 'AI Applications',
          slug: 'ai-applications',
          description: 'Intelligent workflows and assistive developer tools',
          sortOrder: 1,
        },
        {
          name: 'Music & Entertainment',
          slug: 'music-entertainment',
          description: 'Audio players, media utilities, and creative entertainment apps',
          sortOrder: 2,
        },
        {
          name: 'Productivity',
          slug: 'productivity',
          description: 'Focused writing, planning, and daily execution apps',
          sortOrder: 3,
        },
        {
          name: 'Utilities',
          slug: 'utilities',
          description: 'Lightweight developer and system utilities',
          sortOrder: 4,
        },
        {
          name: 'Web Applications',
          slug: 'web-applications',
          description: 'Browser-native tools and interactive web platforms',
          sortOrder: 5,
        },
      ]);

      // 4. Social Accounts
      await db.insert(socialAccounts).values([
        {
          platform: 'Facebook',
          title: 'Swapnil Biswas on Facebook',
          username: 'Swapnil Biswas',
          profileUrl: 'https://www.facebook.com/share/1bptGB8Vdn/',
          imageUrl: '/assets/aistudio/1796146964713_b24d18a7.jpg',
          description:
            'Personal updates, project launches, and community posts on Facebook.',
          followerCount: '',
          featured: true,
          isActive: true,
          sortOrder: 1,
        },
        {
          platform: 'Instagram',
          title: 'Swapnil Biswas on Instagram',
          username: '@swapnilbiswas48',
          profileUrl:
            'https://www.instagram.com/swapnilbiswas48?jplx=NnJ2NHV2cmgzeHJx',
          imageUrl: '/assets/aistudio/1796146964713_b24d18a7.jpg',
          description:
            'Interface studies, photography, and work-in-progress product shots.',
          followerCount: '',
          featured: true,
          isActive: true,
          sortOrder: 2,
        },
      ]);

      // 5. Technical Skills
      await db.insert(skills).values([
        {
          name: 'TypeScript',
          category: 'Languages',
          proficiency: 'Core',
          icon: 'Code2',
          sortOrder: 1,
        },
        {
          name: 'Next.js & React',
          category: 'Frameworks',
          proficiency: 'Core',
          icon: 'Layout',
          sortOrder: 2,
        },
        {
          name: 'Node.js & APIs',
          category: 'Backend',
          proficiency: 'Core',
          icon: 'Server',
          sortOrder: 3,
        },
        {
          name: 'Android & Mobile',
          category: 'Mobile',
          proficiency: 'Proficient',
          icon: 'Smartphone',
          sortOrder: 4,
        },
      ]);

      // 6. Career Experience
      await db.insert(experiences).values([
        {
          title: 'Independent Software Creator',
          organization: 'Swapnil Biswas',
          description:
            'Designing, building, and maintaining desktop, mobile, and web software applications.',
          startDate: '2024',
          endDate: '',
          isCurrent: true,
          sortOrder: 1,
        },
      ]);

      // 7. Blog Categories
      await db.insert(blogCategories).values([
        {
          name: 'App Releases',
          slug: 'app-releases',
          description: 'Release announcements and version highlights',
        },
        {
          name: 'Engineering Notes',
          slug: 'engineering-notes',
          description: 'Architecture, performance, and system design essays',
        },
        {
          name: 'Design Craft',
          slug: 'design-craft',
          description: 'Interface typography, themes, and motion details',
        },
      ]);
    } catch (err) {
      console.error('Database seed check failed:', err);
    }
  })();

  return seedPromise;
}
