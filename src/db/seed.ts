import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  appChangelogs,
  appDownloads,
  appFeatures,
  appMedia,
  apps,
  blogCategories,
  blogPosts,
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
          'Architecting thoughtful software tools, creative studios, and modern digital experiences.',
        bio: `I design and engineer focused software products across desktop, web, and mobile platforms. Over the past several years I have shipped productivity tools, spatial audio utilities, and creative studios including Maya Studio and Neel Studio.\n\nEverything in this portfolio—from application release notes and download destinations to social channels and engineering essays—is managed directly through the integrated studio CMS.`,
        location: 'Jhenidah, Bangladesh',
        contactEmail: 'swapnilbiswas282@gmail.com',
        whatsappUrl: '',
        interests: [
          'Human-Centered AI Interfaces',
          'Local-First Software Architecture',
          'Digital Audio Processing',
          'Developer Ergonomics',
          'Minimalist Design Systems',
        ],
        futureGoals:
          'Building calm, fast, privacy-respecting creative tools that respect user attention and work seamlessly offline.',
      });

      // 2. Website Settings
      const defaultSettings = [
        { settingKey: 'site_name', settingValue: 'Swapnil Biswas' },
        { settingKey: 'hero_title', settingValue: 'Building Ideas Into Reality.' },
        {
          settingKey: 'hero_subtitle',
          settingValue: '',
        },
        {
          settingKey: 'announcement_banner',
          settingValue: '',
        },
        {
          settingKey: 'footer_tagline',
          settingValue:
            'Independent software studio crafting fast, minimalist applications across web, desktop, and mobile.',
        },
        {
          settingKey: 'seo_default_title',
          settingValue: 'Swapnil Biswas — Developer Portfolio & App Studio',
        },
        {
          settingKey: 'seo_default_description',
          settingValue:
            'Explore applications, Maya Studio & Neel Studio projects, development updates, and social channels by Swapnil Biswas.',
        },
      ];
      await db
        .insert(websiteSettings)
        .values(defaultSettings)
        .onConflictDoNothing();

      // 3. App Categories
      const insertedCategories = await db
        .insert(categories)
        .values([
          {
            name: 'AI Applications',
            slug: 'ai-applications',
            description: 'Intelligent workflows and assistive developer tools',
            sortOrder: 1,
          },
          {
            name: 'Music & Entertainment',
            slug: 'music-entertainment',
            description: 'Audio players, studio utilities, and creative media tools',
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
        ])
        .returning();

      const catBySlug = new Map(insertedCategories.map((c) => [c.slug, c.id]));

      // 4. Applications & Projects
      const [pulseApp] = await db
        .insert(apps)
        .values({
          name: 'Pulse Workspace',
          slug: 'pulse-workspace',
          shortDescription:
            'Local-first AI code notebook and architecture canvas built for high-signal engineering sprints.',
          fullDescription: `Pulse Workspace unifies local code indexing, architectural diagramming, and model-assisted refactoring inside a single distraction-free desktop environment.\n\nInstead of scattering context across browser tabs and disconnected notes, Pulse keeps your repository structure, benchmark traces, and technical notes synchronized in one fast workspace.`,
          categoryId: catBySlug.get('ai-applications') ?? null,
          logoUrl: '/images/app-pulse-workspace.jpg',
          coverImageUrl: '/images/app-pulse-workspace.jpg',
          version: '2.4.0',
          releaseDate: '2026-04-12',
          updatedReleaseDate: '2026-11-18',
          status: 'Released',
          featured: true,
          isPublished: true,
          isProjectOnly: false,
          platforms: ['macOS', 'Windows', 'Web App'],
          purposeUseCases:
            'Ideal for solo founders, systems engineers, and technical leads mapping complex codebases and tracking architecture decisions.',
          technicalSpecs:
            'Built with TypeScript, Rust core indexer, WebGPU canvas renderer, and encrypted local SQLite storage.',
          minimumRequirements: 'macOS 13+ or Windows 11 · 8 GB RAM · 250 MB free disk space',
          upcomingFeatures:
            'Offline team snapshot sharing, terminal split panes, and custom plugin scripting.',
          privacyPolicyUrl: '/privacy',
          termsUrl: '/terms',
          sortOrder: 1,
        })
        .returning();

      await db.insert(appFeatures).values([
        {
          appId: pulseApp.id,
          title: 'Sub-20ms Symbol Search',
          description:
            'Incremental Rust-backed AST indexing navigates multi-thousand-file repositories instantaneously.',
          icon: 'Zap',
          sortOrder: 1,
        },
        {
          appId: pulseApp.id,
          title: 'Architecture Canvas',
          description:
            'Pin live code symbols directly onto spatial architecture boards without manual screenshot pasting.',
          icon: 'Layers',
          sortOrder: 2,
        },
        {
          appId: pulseApp.id,
          title: 'Private Local Storage',
          description:
            'Project indexes and annotations stay strictly on your machine with optional zero-knowledge sync.',
          icon: 'Shield',
          sortOrder: 3,
        },
      ]);

      await db.insert(appMedia).values([
        {
          appId: pulseApp.id,
          mediaType: 'screenshot',
          mediaUrl: '/images/app-pulse-workspace.jpg',
          altText: 'Pulse Workspace neural architecture and performance split view',
          sortOrder: 1,
        },
      ]);

      await db.insert(appDownloads).values([
        {
          appId: pulseApp.id,
          platform: 'macOS',
          label: 'Download for macOS (Universal)',
          downloadUrl: 'https://github.com/swapnilbiswas-dev/pulse-workspace/releases',
          version: '2.4.0',
          isActive: true,
          sortOrder: 1,
        },
        {
          appId: pulseApp.id,
          platform: 'Windows',
          label: 'Download for Windows (x64)',
          downloadUrl: 'https://github.com/swapnilbiswas-dev/pulse-workspace/releases',
          version: '2.4.0',
          isActive: true,
          sortOrder: 2,
        },
        {
          appId: pulseApp.id,
          platform: 'Web App',
          label: 'Launch Web Preview',
          downloadUrl: 'https://pulse.swapnilbiswas.dev',
          version: '2.4.0',
          isActive: true,
          sortOrder: 3,
        },
      ]);

      await db.insert(appChangelogs).values([
        {
          appId: pulseApp.id,
          version: '2.4.0',
          title: 'Spatial Graph Clustering & Dark Contrast Polish',
          description:
            'Added automatic dependency clustering on architecture boards, reduced memory usage by 28%, and refined dark mode contrast.',
          releaseDate: '2026-11-18',
        },
        {
          appId: pulseApp.id,
          version: '2.3.0',
          title: 'Diff Timeline Snapshots',
          description:
            'Compare benchmark curves side by side across git commits inside the inspector drawer.',
          releaseDate: '2026-09-02',
        },
      ]);

      // App 2: Cadence Audio
      const [cadenceApp] = await db
        .insert(apps)
        .values({
          name: 'Cadence Audio',
          slug: 'cadence-audio',
          shortDescription:
            'Bit-perfect lossless music player and tactile stem mixer for mobile and desktop listeners.',
          fullDescription: `Cadence Audio brings studio-grade playback clarity and tactile waveform scrubbing to your local FLAC, WAV, and ALAC library.\n\nDesigned with zero clutter and responsive hardware-inspired controls, Cadence lets you audition stems, match loudness targets, and organize listening rooms effortlessly.`,
          categoryId: catBySlug.get('music-entertainment') ?? null,
          logoUrl: '/images/app-cadence-audio.jpg',
          coverImageUrl: '/images/app-cadence-audio.jpg',
          version: '1.8.2',
          releaseDate: '2026-02-20',
          updatedReleaseDate: '2026-10-30',
          status: 'Released',
          featured: true,
          isPublished: true,
          isProjectOnly: false,
          platforms: ['Android', 'macOS', 'Windows'],
          purposeUseCases:
            'Built for musicians, mastering engineers, and audiophiles who prefer owning and curating local high-resolution audio libraries.',
          technicalSpecs:
            'Custom 64-bit floating-point DSP pipeline with gapless playback and ReplayGain 2.0 loudness normalization.',
          minimumRequirements: 'Android 11+, macOS 13+, or Windows 10+',
          upcomingFeatures: 'Parametric 10-band room EQ presets and wireless desktop remote.',
          privacyPolicyUrl: '/privacy',
          termsUrl: '/terms',
          sortOrder: 2,
        })
        .returning();

      await db.insert(appFeatures).values([
        {
          appId: cadenceApp.id,
          title: 'Bit-Perfect Audio Engine',
          description:
            'Direct DAC output bypasses OS resampling to preserve transient accuracy across high-res tracks.',
          icon: 'Music',
          sortOrder: 1,
        },
        {
          appId: cadenceApp.id,
          title: 'High-Resolution Waveform Scrubbing',
          description:
            'Instantaneous peak-map rendering lets you jump cleanly to chorus markers and intro cues.',
          icon: 'Sliders',
          sortOrder: 2,
        },
      ]);

      await db.insert(appMedia).values([
        {
          appId: cadenceApp.id,
          mediaType: 'screenshot',
          mediaUrl: '/images/app-cadence-audio.jpg',
          altText: 'Cadence Audio hardware-inspired waveform controller',
          sortOrder: 1,
        },
      ]);

      await db.insert(appDownloads).values([
        {
          appId: cadenceApp.id,
          platform: 'Android APK',
          label: 'Download Android APK',
          downloadUrl: 'https://github.com/swapnilbiswas-dev/cadence-audio/releases',
          version: '1.8.2',
          isActive: true,
          sortOrder: 1,
        },
        {
          appId: cadenceApp.id,
          platform: 'Google Play',
          label: 'Get it on Google Play',
          downloadUrl: 'https://play.google.com/store',
          version: '1.8.2',
          isActive: true,
          sortOrder: 2,
        },
        {
          appId: cadenceApp.id,
          platform: 'Windows',
          label: 'Download Windows Installer',
          downloadUrl: 'https://github.com/swapnilbiswas-dev/cadence-audio/releases',
          version: '1.8.2',
          isActive: true,
          sortOrder: 3,
        },
      ]);

      await db.insert(appChangelogs).values([
        {
          appId: cadenceApp.id,
          version: '1.8.2',
          title: 'Gapless Cue Sheet Support',
          description:
            'Added full .cue track splitting for live album recordings and reduced Android battery drain during background playback.',
          releaseDate: '2026-10-30',
        },
      ]);

      // App 3: Lattice DevKit
      const [latticeApp] = await db
        .insert(apps)
        .values({
          name: 'Lattice DevKit',
          slug: 'lattice-devkit',
          shortDescription:
            'Modular clipboard history, JSON schema inspector, and regex workbench in a crisp desktop utility.',
          fullDescription: `Lattice DevKit replaces five single-purpose browser bookmarks with a fast, offline developer utility bar.\n\nInspect JWT claims safely offline, diff structured JSON payloads, test regular expressions against multi-line logs, and convert color tokens in seconds.`,
          categoryId: catBySlug.get('utilities') ?? null,
          logoUrl: '/images/app-lattice-tools.jpg',
          coverImageUrl: '/images/app-lattice-tools.jpg',
          version: '1.3.0',
          releaseDate: '2026-06-05',
          updatedReleaseDate: '2026-11-04',
          status: 'Beta',
          featured: true,
          isPublished: true,
          isProjectOnly: false,
          platforms: ['Web App', 'macOS', 'Windows'],
          purposeUseCases:
            'Everyday engineering tasks where pasting sensitive API payloads into random third-party websites is unacceptable.',
          technicalSpecs:
            '100% client-side execution with WebAssembly diffing and zero outbound network calls.',
          minimumRequirements: 'Any modern browser or macOS/Windows desktop',
          upcomingFeatures: 'Cron expression visualizer and SQL formatter.',
          privacyPolicyUrl: '/privacy',
          termsUrl: '/terms',
          sortOrder: 3,
        })
        .returning();

      await db.insert(appFeatures).values([
        {
          appId: latticeApp.id,
          title: 'Zero-Network Privacy',
          description:
            'Every decoder, formatter, and diff tool runs locally so sensitive tokens never leave your device.',
          icon: 'Lock',
          sortOrder: 1,
        },
        {
          appId: latticeApp.id,
          title: 'Keyboard-First Command Palette',
          description:
            'Switch between JSON diff, Base64, UUID, and timestamp converters in two keystrokes.',
          icon: 'Terminal',
          sortOrder: 2,
        },
      ]);

      await db.insert(appDownloads).values([
        {
          appId: latticeApp.id,
          platform: 'Web App',
          label: 'Open Web Workbench',
          downloadUrl: 'https://lattice.swapnilbiswas.dev',
          version: '1.3.0',
          isActive: true,
          sortOrder: 1,
        },
      ]);

      // App 4: Meridian Notes (App)
      await db.insert(apps).values({
        name: 'Meridian Notes',
        slug: 'meridian-notes',
        shortDescription:
          'Calm daily journal and markdown knowledge graph designed around single-column typography.',
        fullDescription: `Meridian Notes is an upcoming personal knowledge companion focused on long-form clarity, backlink discovery, and distraction-free daily writing.\n\nCurrently in active development with early previews scheduled for early 2027.`,
        categoryId: catBySlug.get('productivity') ?? null,
        logoUrl: '/images/blog-studio-desk.jpg',
        coverImageUrl: '/images/blog-studio-desk.jpg',
        version: '0.7.0',
        releaseDate: '2027-02-01',
        updatedReleaseDate: '2026-11-25',
        status: 'Beta',
        featured: false,
        isPublished: true,
        isProjectOnly: false,
        platforms: ['Web App', 'iOS', 'macOS'],
        purposeUseCases: 'Writers, researchers, and engineers keeping evergreen technical notebooks.',
        technicalSpecs: 'CRDT sync engine, plain-text Markdown vault compatibility.',
        minimumRequirements: 'macOS 14+ or iOS 17+',
        upcomingFeatures: 'Public read-only garden publishing and PDF monograph export.',
        privacyPolicyUrl: '/privacy',
        termsUrl: '/terms',
        sortOrder: 4,
      });

      // Project 1: Maya Studio
      await db.insert(apps).values({
        name: 'Maya Studio',
        slug: 'maya-studio',
        shortDescription:
          'Interactive creative design & visual prototyping studio focused on motion systems and web craft.',
        fullDescription: `Maya Studio is Swapnil Biswas's dedicated design-engineering initiative crafting interactive canvases, generative visual shaders, and expressive web typography systems.\n\nFrom experimental brand storytelling to high-precision component libraries, Maya Studio bridges aesthetic minimalism with responsive engineering.`,
        categoryId: catBySlug.get('web-applications') ?? null,
        logoUrl: '/images/blog-studio-desk.jpg',
        coverImageUrl: '/images/blog-studio-desk.jpg',
        version: '2.0.0',
        releaseDate: '2026-05-15',
        updatedReleaseDate: '2026-11-20',
        status: 'Released',
        featured: true,
        isPublished: true,
        isProjectOnly: true,
        platforms: ['Web App', 'macOS'],
        purposeUseCases:
          'Visual storytelling, interactive product launches, and custom motion design systems.',
        technicalSpecs:
          'Next.js App Router, Canvas 2D/WebGL shaders, Framer Motion spring physics.',
        minimumRequirements: 'Any modern evergreen browser',
        upcomingFeatures: 'Real-time shader playground and exportable motion presets.',
        privacyPolicyUrl: '/privacy',
        termsUrl: '/terms',
        sortOrder: 5,
      });

      // Project 2: Neel Studio
      await db.insert(apps).values({
        name: 'Neel Studio',
        slug: 'neel-studio',
        shortDescription:
          'Next-generation audio, AI workflow, and developer tooling lab building focused creative software.',
        fullDescription: `Neel Studio is an experimental R&D software lab exploring intelligent developer workflows, low-latency audio engines, and spatial computing tools.\n\nSeveral flagship utilities started inside Neel Studio before graduating into standalone cross-platform applications.`,
        categoryId: catBySlug.get('ai-applications') ?? null,
        logoUrl: '/images/app-cadence-audio.jpg',
        coverImageUrl: '/images/app-cadence-audio.jpg',
        version: '1.2.0',
        releaseDate: '2026-08-10',
        updatedReleaseDate: '2026-11-28',
        status: 'In Development',
        featured: true,
        isPublished: true,
        isProjectOnly: true,
        platforms: ['Web App', 'macOS', 'Linux'],
        purposeUseCases:
          'Experimental AI prototypes, real-time audio pipelines, and open-source developer SDKs.',
        technicalSpecs:
          'TypeScript, Rust DSP modules, WebAssembly compute kernels, and PostgreSQL.',
        minimumRequirements: 'Modern browser or 64-bit desktop OS',
        upcomingFeatures: 'Collaborative cloud sandboxes and CLI workflow orchestration.',
        privacyPolicyUrl: '/privacy',
        termsUrl: '/terms',
        sortOrder: 6,
      });

      // 5. Social Media Hub (Multiple accounts per platform!)
      await db.insert(socialAccounts).values([
        {
          platform: 'YouTube',
          title: 'Swapnil Builds — Software & App Dev',
          username: '@swapnilbuilds',
          profileUrl: 'https://youtube.com/@swapnilbuilds',
          imageUrl: '/images/developer-portrait.jpg',
          description:
            'Deep dives into building full-stack products, UI craft, and behind-the-scenes devlogs.',
          followerCount: '24.5K subscribers',
          featured: true,
          isActive: true,
          sortOrder: 1,
        },
        {
          platform: 'YouTube',
          title: 'Swapnil Sound & Synths',
          username: '@swapnilsound',
          profileUrl: 'https://youtube.com/@swapnilsound',
          imageUrl: '/images/app-cadence-audio.jpg',
          description:
            'Audio programming experiments, DSP breakdowns, and ambient synth sessions.',
          followerCount: '8.2K subscribers',
          featured: false,
          isActive: true,
          sortOrder: 2,
        },
        {
          platform: 'TikTok',
          title: '60-Second Dev Tips',
          username: '@swapnil.codes',
          profileUrl: 'https://tiktok.com/@swapnil.codes',
          imageUrl: '/images/app-pulse-workspace.jpg',
          description:
            'Quick UI micro-interactions, TypeScript tricks, and app release previews.',
          followerCount: '41K followers',
          featured: true,
          isActive: true,
          sortOrder: 3,
        },
        {
          platform: 'TikTok',
          title: 'Studio Desk & Gear',
          username: '@swapnil.desk',
          profileUrl: 'https://tiktok.com/@swapnil.desk',
          imageUrl: '/images/blog-studio-desk.jpg',
          description:
            'Minimalist workstation setups, mechanical keyboards, and calm daily routines.',
          followerCount: '12.4K followers',
          featured: false,
          isActive: true,
          sortOrder: 4,
        },
        {
          platform: 'GitHub',
          title: 'Open Source & SDKs',
          username: 'swapnilbiswas-dev',
          profileUrl: 'https://github.com/swapnilbiswas-dev',
          imageUrl: '/images/app-lattice-tools.jpg',
          description:
            'Public repositories, TypeScript libraries, and desktop utility releases.',
          followerCount: '1.9K followers',
          featured: true,
          isActive: true,
          sortOrder: 5,
        },
        {
          platform: 'X',
          title: 'Shipping Notes & Thoughts',
          username: '@swapnilbiswas_dev',
          profileUrl: 'https://x.com/swapnilbiswas_dev',
          imageUrl: '/images/developer-portrait.jpg',
          description:
            'Daily build logs, design critiques, and product launch announcements.',
          followerCount: '9.6K followers',
          featured: true,
          isActive: true,
          sortOrder: 6,
        },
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
          sortOrder: 6,
        },
        {
          platform: 'Instagram',
          title: 'Visual Design & Studio Life',
          username: '@swapnilbiswas48',
          profileUrl: 'https://www.instagram.com/swapnilbiswas48?jplx=NnJ2NHV2cmgzeHJx',
          imageUrl: '/assets/aistudio/1796146964713_b24d18a7.jpg',
          description:
            'Interface studies, photography, and work-in-progress product shots.',
          followerCount: '6.8K followers',
          featured: true,
          isActive: true,
          sortOrder: 7,
        },
        {
          platform: 'LinkedIn',
          title: 'Professional Profile',
          username: 'swapnilbiswas-eng',
          profileUrl: 'https://linkedin.com/in/swapnilbiswas-eng',
          imageUrl: '/images/developer-portrait.jpg',
          description:
            'Engineering leadership, architecture consulting, and career milestones.',
          followerCount: '4.3K connections',
          featured: false,
          isActive: true,
          sortOrder: 8,
        },
      ]);

      // 6. Technical Skills
      await db.insert(skills).values([
        { name: 'TypeScript', category: 'Languages', proficiency: 'Core', icon: 'Code2', sortOrder: 1 },
        { name: 'Rust', category: 'Languages', proficiency: 'Advanced', icon: 'Cpu', sortOrder: 2 },
        { name: 'SQL & PostgreSQL', category: 'Databases', proficiency: 'Core', icon: 'Database', sortOrder: 3 },
        { name: 'Next.js & React', category: 'Frameworks', proficiency: 'Core', icon: 'Layout', sortOrder: 4 },
        { name: 'Node.js & Edge APIs', category: 'Backend', proficiency: 'Core', icon: 'Server', sortOrder: 5 },
        { name: 'Tailwind CSS & Motion', category: 'Design Engineering', proficiency: 'Core', icon: 'Sparkles', sortOrder: 6 },
        { name: 'Android & Kotlin', category: 'Mobile', proficiency: 'Proficient', icon: 'Smartphone', sortOrder: 7 },
        { name: 'Docker & Cloud Run', category: 'Infrastructure', proficiency: 'Advanced', icon: 'Cloud', sortOrder: 8 },
      ]);

      // 7. Career & Experience
      await db.insert(experiences).values([
        {
          title: 'Founder & Independent Software Creator',
          organization: 'Maya Studio & Neel Studio',
          description:
            'Designing, building, and maintaining desktop, mobile, and web software products alongside creative studios Maya Studio and Neel Studio.',
          startDate: '2024',
          endDate: '',
          isCurrent: true,
          sortOrder: 1,
        },
        {
          title: 'Senior Full-Stack Product Engineer',
          organization: 'LinearCraft Systems',
          description:
            'Led frontend architecture and real-time collaboration workflows for developer observability tooling serving 80,000+ monthly active engineers.',
          startDate: '2021',
          endDate: '2024',
          isCurrent: false,
          sortOrder: 2,
        },
        {
          title: 'Software Engineer — Audio & Media',
          organization: 'Sonora Labs',
          description:
            'Engineered cross-platform audio playback pipelines and responsive waveform editors for mobile and desktop clients.',
          startDate: '2019',
          endDate: '2021',
          isCurrent: false,
          sortOrder: 3,
        },
      ]);

      // 8. Blog Categories & Posts
      const insertedBlogCats = await db
        .insert(blogCategories)
        .values([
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
        ])
        .returning();

      const blogCatMap = new Map(insertedBlogCats.map((c) => [c.slug, c.id]));

      await db.insert(blogPosts).values([
        {
          title: 'Pulse Workspace 2.4: Spatial Architecture & Sub-20ms Indexing',
          slug: 'pulse-workspace-2-4-release',
          excerpt:
            'A deep look into how we reduced repository indexing latency by 42% and introduced automatic dependency clustering.',
          content: `## Why We Rebuilt the Indexer\n\nDeveloper tools live or die by responsiveness. Every time an editor pauses for 300 milliseconds during symbol lookup, focus breaks.\n\nIn **Pulse Workspace 2.4**, we moved our incremental syntax tree cache to a memory-mapped local store:\n\n- **42% faster cold repository scans** on projects exceeding 5,000 modules.\n- **Automatic dependency clustering** on architecture boards so related services group cleanly.\n- **Refined dark-mode optical contrast** tuned for long evening sessions.\n\nYou can download version 2.4.0 directly from the [Pulse Workspace application page](/apps/pulse-workspace).`,
          coverImageUrl: '/images/app-pulse-workspace.jpg',
          authorName: 'Swapnil Biswas',
          categoryId: blogCatMap.get('app-releases') ?? null,
          contentType: 'App Releases',
          tags: ['Pulse Workspace', 'Rust', 'Performance'],
          status: 'published',
          publishedAt: new Date('2026-11-18T09:00:00Z'),
          seoTitle: 'Pulse Workspace 2.4 Release Notes & Architecture',
          seoDescription:
            'Explore the new spatial architecture canvas and sub-20ms Rust symbol indexer in Pulse Workspace 2.4.',
        },
        {
          title: 'Designing Calm Software in Dual Light & Dark Themes',
          slug: 'designing-calm-software-dual-themes',
          excerpt:
            'Practical principles for balancing warm paper surfaces, obsidian dark mode contrast, and restraint in product interfaces.',
          content: `## Contrast Without Visual Fatigue\n\nGreat software should feel quiet until you need it to speak. When designing interfaces that support both light and dark modes, simply inverting hex colors breaks hierarchy.\n\n### Three Rules We Follow\n\n1. **Keep neutrals cohesive**: Warm stone paper in light mode pairs naturally with deep charcoal surfaces in dark mode.\n2. **Reserve accent color for action**: A single coral-orange accent draws the eye strictly to primary triggers and active states.\n3. **Use tabular figures everywhere**: Numbers in changelogs, analytics, and ratings should align cleanly without horizontal jitter.`,
          coverImageUrl: '/images/blog-studio-desk.jpg',
          authorName: 'Swapnil Biswas',
          categoryId: blogCatMap.get('design-craft') ?? null,
          contentType: 'Technical Articles',
          tags: ['Design Systems', 'Typography', 'UI Craft'],
          status: 'published',
          publishedAt: new Date('2026-11-05T10:30:00Z'),
          seoTitle: 'Designing Calm Software in Dual Light & Dark Themes',
          seoDescription:
            'How to craft readable, low-fatigue light and dark interfaces using cohesive neutrals and intentional accent restraint.',
        },
        {
          title: 'Cadence Audio 1.8.2: Gapless Playback & Cue Sheet Support',
          slug: 'cadence-audio-1-8-2-update',
          excerpt:
            'Lossless live album transitions, lower background battery usage on Android, and precision waveform scrubbing.',
          content: `## Listening Without Interruptions\n\nLive albums and continuous DJ mixes fall apart when a player inserts a 50ms silence gap between tracks.\n\nCadence Audio 1.8.2 introduces seamless pre-buffered PCM ring transitions alongside full \`.cue\` sheet parsing for archival FLAC recordings.\n\nHead over to the [Cadence Audio page](/apps/cadence-audio) to grab the updated Android APK or Windows installer.`,
          coverImageUrl: '/images/app-cadence-audio.jpg',
          authorName: 'Swapnil Biswas',
          categoryId: blogCatMap.get('app-releases') ?? null,
          contentType: 'Development Updates',
          tags: ['Cadence Audio', 'Audio DSP', 'Android'],
          status: 'published',
          publishedAt: new Date('2026-10-30T14:00:00Z'),
          seoTitle: 'Cadence Audio 1.8.2 — Gapless Playback Update',
          seoDescription:
            'Learn about gapless PCM buffering and cue sheet support in Cadence Audio 1.8.2.',
        },
      ]);
    } catch (err) {
      console.error('Database seed check failed:', err);
      seedPromise = null;
    }
  })();

  return seedPromise;
}
