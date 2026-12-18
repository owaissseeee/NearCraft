import {
  PrismaClient,
  UserRole,
  PricingType,
  MessageType,
  QuoteFrequency,
  QuoteStatus,
  RecurrenceRule,
  BookingStatus,
  PaymentMethod,
  RequestStatus,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function makeSvgPortfolio(title: string, bg: string, accent: string): string {
  const safe = title.replace(/[<>&"']/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400"><rect width="640" height="400" fill="${bg}"/><circle cx="520" cy="90" r="110" fill="${accent}" fill-opacity="0.18"/><rect x="44" y="250" width="220" height="14" rx="7" fill="${accent}" fill-opacity="0.35"/><rect x="44" y="278" width="140" height="10" rx="5" fill="${accent}" fill-opacity="0.22"/><text x="44" y="220" font-family="system-ui, sans-serif" font-size="26" font-weight="700" fill="#122620">${safe}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

async function main() {
  console.log("Resetting existing NearCraft database...");
  await prisma.review.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.localRequest.deleteMany();
  await prisma.serviceListing.deleteMany();
  await prisma.freelancerProfile.deleteMany();
  await prisma.pricingBenchmark.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("demo1234", 10);

  console.log("Seeding M7 PricingBenchmark categories...");
  const benchmarks = [
    {
      category: "Music & Lessons",
      unit: "per session",
      localMinPrice: 350,
      localMedianPrice: 550,
      localMaxPrice: 850,
      proAgencyAvgPrice: 1100,
      sampleSize: 42,
    },
    {
      category: "Tutoring",
      unit: "per hour",
      localMinPrice: 300,
      localMedianPrice: 500,
      localMaxPrice: 800,
      proAgencyAvgPrice: 950,
      sampleSize: 58,
    },
    {
      category: "Home & Repair",
      unit: "per session",
      localMinPrice: 250,
      localMedianPrice: 450,
      localMaxPrice: 750,
      proAgencyAvgPrice: 900,
      sampleSize: 36,
    },
    {
      category: "Creative & Design",
      unit: "per project",
      localMinPrice: 600,
      localMedianPrice: 1200,
      localMaxPrice: 2200,
      proAgencyAvgPrice: 3200,
      sampleSize: 29,
    },
    {
      category: "Tech & Side Projects",
      unit: "per hour",
      localMinPrice: 400,
      localMedianPrice: 650,
      localMaxPrice: 1100,
      proAgencyAvgPrice: 1650,
      sampleSize: 34,
    },
    {
      category: "Fitness & Wellness",
      unit: "per session",
      localMinPrice: 300,
      localMedianPrice: 450,
      localMaxPrice: 700,
      proAgencyAvgPrice: 880,
      sampleSize: 41,
    },
    {
      category: "Handmade & Crafts",
      unit: "per project",
      localMinPrice: 400,
      localMedianPrice: 800,
      localMaxPrice: 1500,
      proAgencyAvgPrice: 1950,
      sampleSize: 24,
    },
    {
      category: "Photography & Video",
      unit: "per session",
      localMinPrice: 700,
      localMedianPrice: 1100,
      localMaxPrice: 2000,
      proAgencyAvgPrice: 2900,
      sampleSize: 21,
    },
    {
      category: "Home Cooking & Baking",
      unit: "per order",
      localMinPrice: 350,
      localMedianPrice: 600,
      localMaxPrice: 1200,
      proAgencyAvgPrice: 1500,
      sampleSize: 28,
    },
    {
      category: "Tailoring & Alterations",
      unit: "per project",
      localMinPrice: 200,
      localMedianPrice: 400,
      localMaxPrice: 750,
      proAgencyAvgPrice: 950,
      sampleSize: 31,
    },
    {
      category: "Pet Care & Walking",
      unit: "per session",
      localMinPrice: 250,
      localMedianPrice: 400,
      localMaxPrice: 650,
      proAgencyAvgPrice: 850,
      sampleSize: 19,
    },
    {
      category: "Event & Local Help",
      unit: "per hour",
      localMinPrice: 300,
      localMedianPrice: 500,
      localMaxPrice: 900,
      proAgencyAvgPrice: 1200,
      sampleSize: 17,
    },
    {
      category: "Other",
      unit: "per session",
      localMinPrice: 300,
      localMedianPrice: 550,
      localMaxPrice: 950,
      proAgencyAvgPrice: 1150,
      sampleSize: 22,
    },
  ];

  for (const b of benchmarks) {
    await prisma.pricingBenchmark.create({ data: b });
  }

  console.log("Seeding Demo Client & Reviewers in Jamia Nagar / Okhla...");
  const demoClient = await prisma.user.create({
    data: {
      name: "Aarav Mehta",
      email: "client@demo.com",
      passwordHash,
      role: UserRole.CLIENT,
      neighborhood: "Jamia Nagar",
      latitude: 28.5621,
      longitude: 77.2801,
    },
  });

  const reviewerTwo = await prisma.user.create({
    data: {
      name: "Zoya Siddiqui",
      email: "zoya.neighbor@demo.com",
      passwordHash,
      role: UserRole.CLIENT,
      neighborhood: "Okhla Vihar",
      latitude: 28.5644,
      longitude: 77.2917,
    },
  });

  const reviewerThree = await prisma.user.create({
    data: {
      name: "Kabir Malhotra",
      email: "kabir.local@demo.com",
      passwordHash,
      role: UserRole.CLIENT,
      neighborhood: "New Friends Colony",
      latitude: 28.5672,
      longitude: 77.2698,
    },
  });

  interface FreelancerSeed {
    name: string;
    email: string;
    role: UserRole;
    neighborhood: string;
    latitude: number;
    longitude: number;
    headline: string;
    bio: string;
    isNewSeller: boolean;
    completedGigs: number;
    avgRating: number;
    reviewCount: number;
    responseTimeMins: number;
    serviceRadiusKm: number;
    meetsInPerson: boolean;
    offersRemote: boolean;
    availability: string[];
    listing: {
      title: string;
      category: string;
      description: string;
      pricingType: PricingType;
      basePrice: number;
      supportsRecurring: boolean;
      tags: string;
      portfolioColor: [string, string];
    };
    sampleReviews?: Array<{
      reviewerId: string;
      rating: number;
      punctualityRating: number;
      valueRating: number;
      comment: string;
    }>;
  }

  const freelancers: FreelancerSeed[] = [
    {
      name: "Ananya Iyer",
      email: "ananya.piano@demo.com",
      role: UserRole.FREELANCER,
      neighborhood: "Jamia Nagar",
      latitude: 28.5635,
      longitude: 77.2832,
      headline: "Trinity Grade 8 Pianist & Neighborhood Sight-Reading Coach",
      bio: "Teaching upright piano and keyboard near Jamia Millia Metro & Okhla Vihar. Relaxed posture, chord theory, and songs you actually want to play.",
      isNewSeller: false,
      completedGigs: 14,
      avgRating: 4.9,
      reviewCount: 3,
      responseTimeMins: 10,
      serviceRadiusKm: 5,
      meetsInPerson: true,
      offersRemote: true,
      availability: ["Tue 6-8 PM", "Thu 6-8 PM", "Sat 9-12 PM", "Sun 10-1 PM"],
      listing: {
        title: "Upright Piano & Beginner Sight-Reading Lessons",
        category: "Music & Lessons",
        description:
          "Structured 60-minute neighborhood piano lessons for adults and kids right near Jamia Nagar & Sukhdev Vihar.",
        pricingType: PricingType.PER_SESSION,
        basePrice: 500,
        supportsRecurring: true,
        tags: "piano,keyboard,music theory,jamia nagar,beginners",
        portfolioColor: ["#16161A", "#E7E5E4"],
      },
      sampleReviews: [
        {
          reviewerId: reviewerTwo.id,
          rating: 5,
          punctualityRating: 5,
          valueRating: 5,
          comment: "Patient, structured, and five minutes from Okhla Vihar Metro.",
        },
        {
          reviewerId: reviewerThree.id,
          rating: 5,
          punctualityRating: 5,
          valueRating: 5,
          comment: "My daughter went from zero to playing two melodies in three weekly sessions.",
        },
      ],
    },
    {
      name: "Meera Rao",
      email: "newhobbyist@demo.com",
      role: UserRole.FREELANCER,
      neighborhood: "Okhla Vihar",
      latitude: 28.5644,
      longitude: 77.2917,
      headline: "Small-Batch Sourdough & Custom Celebration Home Baker",
      bio: "Weekend home baker in Okhla Vihar fermenting naturally leavened country loaves, cinnamon rolls, and low-sugar celebration cakes.",
      isNewSeller: true,
      completedGigs: 1,
      avgRating: 0,
      reviewCount: 0,
      responseTimeMins: 12,
      serviceRadiusKm: 4,
      meetsInPerson: true,
      offersRemote: false,
      availability: ["Fri 4-7 PM", "Sat 8 AM-2 PM", "Sun 8 AM-12 PM"],
      listing: {
        title: "Artisan Country Sourdough & Small-Batch Celebration Cakes",
        category: "Home Cooking & Baking",
        description:
          "Baked fresh to order using stone-milled flour and 24-hour cold fermentation. Pickup near Okhla Vihar Metro or delivered within 3 km.",
        pricingType: PricingType.FIXED,
        basePrice: 650,
        supportsRecurring: true,
        tags: "sourdough,home baker,cakes,okhla vihar,weekend",
        portfolioColor: ["#16161A", "#6EE7B7"],
      },
    },
    {
      name: "Arjun Nair",
      email: "freelancer@demo.com",
      role: UserRole.BOTH,
      neighborhood: "Zakir Nagar",
      latitude: 28.5665,
      longitude: 77.2775,
      headline: "Acoustic Guitarist & Fingerpicking Mentor (10 yrs playing)",
      bio: "Software engineer by day, acoustic guitar hobbyist by evening around Zakir Nagar & New Friends Colony. Clean fingerstyle and rhythm coaching.",
      isNewSeller: false,
      completedGigs: 11,
      avgRating: 4.8,
      reviewCount: 3,
      responseTimeMins: 8,
      serviceRadiusKm: 6,
      meetsInPerson: true,
      offersRemote: true,
      availability: ["Mon 7-9 PM", "Wed 7-9 PM", "Sat 4-7 PM"],
      listing: {
        title: "Acoustic Guitar & Fingerpicking Coaching",
        category: "Music & Lessons",
        description:
          "Hands-on 1-on-1 guitar sessions covering clean barre chords, fingerstyle patterns, and song accompaniment. Spare guitar available for session 1.",
        pricingType: PricingType.PER_SESSION,
        basePrice: 480,
        supportsRecurring: true,
        tags: "guitar,acoustic,fingerstyle,zakir nagar,lessons",
        portfolioColor: ["#16161A", "#E7E5E4"],
      },
      sampleReviews: [
        {
          reviewerId: reviewerTwo.id,
          rating: 5,
          punctualityRating: 5,
          valueRating: 5,
          comment: "Super clear chord transitions and zero conservatory stiffness.",
        },
      ],
    },
    {
      name: "Vikram Shetty",
      email: "vikram.bikes@demo.com",
      role: UserRole.FREELANCER,
      neighborhood: "Batla House",
      latitude: 28.5692,
      longitude: 77.2848,
      headline: "Endurance Cyclist & Doorstep Hybrid/Road Bike Mechanic",
      bio: "Servicing geared bicycles across Jamia Nagar, Batla House, and NFC for 6 years. I bring torque wrenches and fresh cables straight to your gate.",
      isNewSeller: false,
      completedGigs: 16,
      avgRating: 4.9,
      reviewCount: 3,
      responseTimeMins: 14,
      serviceRadiusKm: 8,
      meetsInPerson: true,
      offersRemote: false,
      availability: ["Tue 7-10 AM", "Thu 7-10 AM", "Sat 7 AM-1 PM", "Sun 7-11 AM"],
      listing: {
        title: "Doorstep Road & Hybrid Bicycle Full Tune-Up",
        category: "Home & Repair",
        description:
          "Complete drivetrain degreasing, derailleur indexing, disc/rim brake alignment, and spoke tension check right at your building gate.",
        pricingType: PricingType.FIXED,
        basePrice: 420,
        supportsRecurring: true,
        tags: "bicycle,bike repair,tune up,batla house,doorstep",
        portfolioColor: ["#16161A", "#E7E5E4"],
      },
      sampleReviews: [
        {
          reviewerId: reviewerThree.id,
          rating: 5,
          punctualityRating: 5,
          valueRating: 5,
          comment: "Fixed my skipping Shimano cassette in 35 minutes right downstairs.",
        },
      ],
    },
    {
      name: "Zaid Khan",
      email: "zaid.keys@demo.com",
      role: UserRole.FREELANCER,
      neighborhood: "Abul Fazal Enclave",
      latitude: 28.5553,
      longitude: 77.2932,
      headline: "Indie Synth & Beginner Keyboard Ear-Training Tutor",
      bio: "Based in Abul Fazal Enclave, opening evening slots for beginners who want to learn chords by ear and compose simple tracks.",
      isNewSeller: true,
      completedGigs: 0,
      avgRating: 0,
      reviewCount: 0,
      responseTimeMins: 15,
      serviceRadiusKm: 5,
      meetsInPerson: true,
      offersRemote: true,
      availability: ["Wed 6-8 PM", "Fri 6-8 PM", "Sun 3-6 PM"],
      listing: {
        title: "Beginner Keyboard Chords & Playing by Ear",
        category: "Music & Lessons",
        description:
          "Learn major/minor triads, inversions, and pop chord progressions without heavy notation. Ideal for adult learners.",
        pricingType: PricingType.PER_SESSION,
        basePrice: 380,
        supportsRecurring: true,
        tags: "keyboard,synth,ear training,abul fazal,music",
        portfolioColor: ["#16161A", "#6EE7B7"],
      },
    },
    {
      name: "Farhan Ali",
      email: "farhan.tech@demo.com",
      role: UserRole.FREELANCER,
      neighborhood: "Nehru Place",
      latitude: 28.5492,
      longitude: 77.2517,
      headline: "Hardware Tinkerer — Laptop SSD Upgrades, Thermal Paste & Linux",
      bio: "Rescuing sluggish laptops near Nehru Place & Kalkaji with clean SSD/RAM swaps, fan cleaning, fresh thermal paste, and Ubuntu setups.",
      isNewSeller: false,
      completedGigs: 12,
      avgRating: 4.8,
      reviewCount: 3,
      responseTimeMins: 11,
      serviceRadiusKm: 7,
      meetsInPerson: true,
      offersRemote: false,
      availability: ["Daily 6-9 PM", "Sat 11 AM-5 PM"],
      listing: {
        title: "Laptop Cleanup, Thermal Repaste & SSD Speed Upgrade",
        category: "Tech & Side Projects",
        description:
          "Cut fan noise and boot times in under 60 minutes. Transparent parts pricing—you bring the SSD or I source it with a bill.",
        pricingType: PricingType.FIXED,
        basePrice: 550,
        supportsRecurring: false,
        tags: "laptop repair,ssd,thermal paste,nehru place,linux",
        portfolioColor: ["#16161A", "#E7E5E4"],
      },
      sampleReviews: [
        {
          reviewerId: reviewerTwo.id,
          rating: 5,
          punctualityRating: 5,
          valueRating: 5,
          comment: "My ThinkPad runs 15°C cooler now. Honest and clean workbench.",
        },
      ],
    },
    {
      name: "Rukhsar Begum",
      email: "rukhsar.tailor@demo.com",
      role: UserRole.FREELANCER,
      neighborhood: "Shaheen Bagh",
      latitude: 28.5495,
      longitude: 77.3025,
      headline: "Neighborhood Boutique Tailor & Custom Alterations",
      bio: "18 years of garment fitting experience working from my quiet home studio in Shaheen Bagh. Fast 48-hour turnaround on hems and custom kurtas.",
      isNewSeller: false,
      completedGigs: 21,
      avgRating: 4.9,
      reviewCount: 3,
      responseTimeMins: 18,
      serviceRadiusKm: 6,
      meetsInPerson: true,
      offersRemote: false,
      availability: ["Mon-Sat 10 AM-6 PM"],
      listing: {
        title: "Precision Garment Alterations & Custom Ethnic Tailoring",
        category: "Tailoring & Alterations",
        description:
          "Exact pin-fittings with 48-hour turnaround on trouser hemming, shirt tapering, and custom stitching.",
        pricingType: PricingType.FIXED,
        basePrice: 420,
        supportsRecurring: false,
        tags: "tailor,alterations,stitching,shaheen bagh,fitting",
        portfolioColor: ["#16161A", "#E7E5E4"],
      },
      sampleReviews: [
        {
          reviewerId: reviewerTwo.id,
          rating: 5,
          punctualityRating: 5,
          valueRating: 5,
          comment: "Got three linen shirts tailored to fit cleanly in two days.",
        },
      ],
    },
    {
      name: "Rohan Kulkarni",
      email: "rohan.math@demo.com",
      role: UserRole.FREELANCER,
      neighborhood: "Sukhdev Vihar",
      latitude: 28.5608,
      longitude: 77.2712,
      headline: "IIT Grad & Calm Math/Physics Tutor (Grades 8–12)",
      bio: "1-on-1 tutoring around Sukhdev Vihar, Jamia Nagar, and NFC, breaking down calculus, mechanics, and board prep with visual intuition.",
      isNewSeller: false,
      completedGigs: 18,
      avgRating: 4.8,
      reviewCount: 3,
      responseTimeMins: 9,
      serviceRadiusKm: 10,
      meetsInPerson: true,
      offersRemote: true,
      availability: ["Tue-Fri 5-8 PM", "Sat 10 AM-4 PM"],
      listing: {
        title: "1-on-1 Math & Physics Concept Coaching (CBSE / ICSE / IB)",
        category: "Tutoring",
        description:
          "Weekly structured sessions with custom practice sheets and past-paper walkthroughs at your home, library, or online.",
        pricingType: PricingType.HOURLY,
        basePrice: 480,
        supportsRecurring: true,
        tags: "math,physics,cbse,sukhdev vihar,tutoring",
        portfolioColor: ["#16161A", "#E7E5E4"],
      },
      sampleReviews: [
        {
          reviewerId: reviewerThree.id,
          rating: 5,
          punctualityRating: 4,
          valueRating: 5,
          comment: "Cleared trigonometry doubts in two sessions without rote formulas.",
        },
      ],
    },
    {
      name: "Tara Fernandes",
      email: "tara.art@demo.com",
      role: UserRole.FREELANCER,
      neighborhood: "New Friends Colony",
      latitude: 28.5672,
      longitude: 77.2698,
      headline: "Illustrator — Hand-Painted Watercolor Pet Portraits & Cards",
      bio: "Architectural designer in NFC sketching South Delhi cafés and painting custom pet portraits on archival 300gsm cotton paper.",
      isNewSeller: true,
      completedGigs: 2,
      avgRating: 5.0,
      reviewCount: 1,
      responseTimeMins: 16,
      serviceRadiusKm: 8,
      meetsInPerson: true,
      offersRemote: true,
      availability: ["Sat 11 AM-6 PM", "Sun 11 AM-6 PM"],
      listing: {
        title: "Custom Watercolor Pet Portrait & Illustrated Gift Card",
        category: "Handmade & Crafts",
        description:
          "Send 2–3 photos of your pet or home and get an original A5/A4 watercolor painting hand-delivered around NFC & Jamia Nagar.",
        pricingType: PricingType.FIXED,
        basePrice: 950,
        supportsRecurring: false,
        tags: "watercolor,portrait,illustration,new friends colony,art",
        portfolioColor: ["#16161A", "#6EE7B7"],
      },
      sampleReviews: [
        {
          reviewerId: reviewerTwo.id,
          rating: 5,
          punctualityRating: 5,
          valueRating: 5,
          comment: "Captured our indie dog's exact expression—delivered neatly framed.",
        },
      ],
    },
    {
      name: "Sneha Menon",
      email: "sneha.photo@demo.com",
      role: UserRole.FREELANCER,
      neighborhood: "Nizamuddin",
      latitude: 28.5919,
      longitude: 77.2507,
      headline: "Natural-Light Portrait & Heritage Walk Photographer",
      bio: "Shooting relaxed outdoor portraits at Sunder Nursery, Humayun's Tomb, or local parks—zero harsh studio flash or bloated agency retainers.",
      isNewSeller: false,
      completedGigs: 9,
      avgRating: 4.7,
      reviewCount: 3,
      responseTimeMins: 20,
      serviceRadiusKm: 12,
      meetsInPerson: true,
      offersRemote: false,
      availability: ["Sat 6:30-10 AM", "Sun 6:30-10 AM", "Fri 4-6 PM"],
      listing: {
        title: "Golden-Hour Portrait & LinkedIn Headshot Walk (20 Edits)",
        category: "Photography & Video",
        description:
          "45-minute outdoor shoot at Sunder Nursery or your neighborhood park with 20 color-graded portraits delivered within 48 hours.",
        pricingType: PricingType.FIXED,
        basePrice: 1100,
        supportsRecurring: false,
        tags: "photography,portraits,sunder nursery,nizamuddin,headshots",
        portfolioColor: ["#16161A", "#E7E5E4"],
      },
      sampleReviews: [
        {
          reviewerId: reviewerThree.id,
          rating: 5,
          punctualityRating: 5,
          valueRating: 4,
          comment: "Comfortable direction and crisp natural tones at Sunder Nursery.",
        },
      ],
    },
    {
      name: "Devika Krishnan",
      email: "devika.yoga@demo.com",
      role: UserRole.FREELANCER,
      neighborhood: "Jasola Vihar",
      latitude: 28.5396,
      longitude: 77.2905,
      headline: "Certified Hatha Yoga & Desk-Mobility Coach",
      bio: "Morning terrace and park yoga sessions in Jasola & Sarita Vihar focused on lower-back relief, breathwork, and steady mobility.",
      isNewSeller: false,
      completedGigs: 10,
      avgRating: 4.8,
      reviewCount: 3,
      responseTimeMins: 12,
      serviceRadiusKm: 6,
      meetsInPerson: true,
      offersRemote: true,
      availability: ["Mon-Fri 6:30-8:30 AM", "Sat 7-9 AM"],
      listing: {
        title: "Morning Hatha Yoga & Back-Mobility Session",
        category: "Fitness & Wellness",
        description:
          "60-minute private or couples mat session at your home terrace or Jasola District Park. Great as a recurring weekly habit.",
        pricingType: PricingType.PER_SESSION,
        basePrice: 400,
        supportsRecurring: true,
        tags: "yoga,mobility,wellness,jasola vihar,morning",
        portfolioColor: ["#16161A", "#E7E5E4"],
      },
      sampleReviews: [
        {
          reviewerId: reviewerTwo.id,
          rating: 5,
          punctualityRating: 5,
          valueRating: 5,
          comment: "My stiff shoulders loosened up within two weeks of Tuesday sessions.",
        },
      ],
    },
    {
      name: "Pranav Joshi",
      email: "pranav.run@demo.com",
      role: UserRole.FREELANCER,
      neighborhood: "Kalkaji",
      latitude: 28.5355,
      longitude: 77.2588,
      headline: "10K Pace Pacer & Beginner Strength Conditioning Buddy",
      bio: "Marathon finisher offering structured accountability runs and park bodyweight conditioning around Kalkaji, Nehru Place, and Okhla.",
      isNewSeller: true,
      completedGigs: 1,
      avgRating: 5.0,
      reviewCount: 1,
      responseTimeMins: 10,
      serviceRadiusKm: 6,
      meetsInPerson: true,
      offersRemote: false,
      availability: ["Tue 6-7:30 AM", "Thu 6-7:30 AM", "Sun 6-8 AM"],
      listing: {
        title: "Couch-to-5K Running Form & Park Conditioning",
        category: "Fitness & Wellness",
        description:
          "In-person pacing, cadence drills, and knee-friendly strength warmup so you stay consistent and injury-free.",
        pricingType: PricingType.PER_SESSION,
        basePrice: 320,
        supportsRecurring: true,
        tags: "running,5k,strength,kalkaji,conditioning",
        portfolioColor: ["#16161A", "#6EE7B7"],
      },
      sampleReviews: [
        {
          reviewerId: reviewerThree.id,
          rating: 5,
          punctualityRating: 5,
          valueRating: 5,
          comment: "Right on time at 6 AM and helped me fix my heel strike.",
        },
      ],
    },
    {
      name: "Siddharth Bose",
      email: "siddharth.dev@demo.com",
      role: UserRole.FREELANCER,
      neighborhood: "Lajpat Nagar",
      latitude: 28.5677,
      longitude: 77.2433,
      headline: "Frontend Mentor — React, Next.js & Portfolio Code Reviews",
      bio: "Sitting down in person at South Delhi cafés or pairing remotely to unblock student capstone projects, Next.js bugs, and interview prep.",
      isNewSeller: false,
      completedGigs: 8,
      avgRating: 4.8,
      reviewCount: 3,
      responseTimeMins: 14,
      serviceRadiusKm: 12,
      meetsInPerson: true,
      offersRemote: true,
      availability: ["Sat 10 AM-5 PM", "Sun 10 AM-5 PM", "Wed 8-10 PM"],
      listing: {
        title: "React / Next.js Pair Debugging & Project Mentorship",
        category: "Tech & Side Projects",
        description:
          "Bring your broken repo or capstone idea—we debug state, TypeScript types, and deployment together in a focused 60-minute session.",
        pricingType: PricingType.HOURLY,
        basePrice: 600,
        supportsRecurring: true,
        tags: "react,nextjs,typescript,lajpat nagar,mentorship",
        portfolioColor: ["#16161A", "#E7E5E4"],
      },
      sampleReviews: [
        {
          reviewerId: reviewerTwo.id,
          rating: 5,
          punctualityRating: 5,
          valueRating: 5,
          comment: "Untangled my Prisma schema and auth cookies in one coffee meetup.",
        },
      ],
    },
    {
      name: "Nisha Kapoor",
      email: "nisha.lang@demo.com",
      role: UserRole.FREELANCER,
      neighborhood: "Hauz Khas",
      latitude: 28.5494,
      longitude: 77.2001,
      headline: "Conversational Hindi & Spoken Urdu/English Coach",
      bio: "Friendly everyday conversation practice for university students and newcomers in Delhi—practical phrases, pronunciation, and confidence.",
      isNewSeller: false,
      completedGigs: 7,
      avgRating: 4.7,
      reviewCount: 3,
      responseTimeMins: 15,
      serviceRadiusKm: 15,
      meetsInPerson: true,
      offersRemote: true,
      availability: ["Tue 7-9 PM", "Thu 7-9 PM", "Sat 11 AM-2 PM"],
      listing: {
        title: "Everyday Spoken Hindi & Conversational Fluency",
        category: "Tutoring",
        description:
          "Practical roleplay sessions with audio flashcards so you can speak naturally in markets, campus, and daily Delhi life.",
        pricingType: PricingType.HOURLY,
        basePrice: 380,
        supportsRecurring: true,
        tags: "hindi,urdu,spoken language,hauz khas,tutor",
        portfolioColor: ["#16161A", "#E7E5E4"],
      },
      sampleReviews: [
        {
          reviewerId: reviewerThree.id,
          rating: 5,
          punctualityRating: 5,
          valueRating: 5,
          comment: "Zero textbook boredom—started speaking natural phrases on day one.",
        },
      ],
    },
    {
      name: "Isha Sharma",
      email: "isha.bakes@demo.com",
      role: UserRole.FREELANCER,
      neighborhood: "Sarita Vihar",
      latitude: 28.5292,
      longitude: 77.2943,
      headline: "Weekend Pet Sitter, Dog Walker & Bento Cake Baker",
      bio: "Trusted neighborhood dog walker in Sarita Vihar & Jasola, plus custom eggless bento cakes for small family celebrations.",
      isNewSeller: true,
      completedGigs: 0,
      avgRating: 0,
      reviewCount: 0,
      responseTimeMins: 18,
      serviceRadiusKm: 10,
      meetsInPerson: true,
      offersRemote: false,
      availability: ["Daily 7-9 AM", "Sat 2-6 PM", "Sun 2-6 PM"],
      listing: {
        title: "Morning Dog Walking & Weekend Pet Sitting",
        category: "Pet Care & Walking",
        description:
          "Gentle 45-minute leash walks around Sarita Vihar & Jasola parks with live photo check-ins.",
        pricingType: PricingType.PER_SESSION,
        basePrice: 350,
        supportsRecurring: true,
        tags: "pet care,dog walking,sarita vihar,jasola",
        portfolioColor: ["#16161A", "#6EE7B7"],
      },
    },
  ];

  console.log("Creating 15 South/South-East Delhi freelancers, listings, and reviews...");
  const createdListingsByEmail: Record<
    string,
    { userId: string; profileId: string; listingId: string }
  > = {};

  for (const f of freelancers) {
    const user = await prisma.user.create({
      data: {
        name: f.name,
        email: f.email,
        passwordHash,
        role: f.role,
        neighborhood: f.neighborhood,
        latitude: f.latitude,
        longitude: f.longitude,
      },
    });

    const profile = await prisma.freelancerProfile.create({
      data: {
        userId: user.id,
        headline: f.headline,
        bio: f.bio,
        isHobbyist: true,
        isNewSeller: f.isNewSeller,
        completedGigs: f.completedGigs,
        avgRating: f.avgRating,
        reviewCount: f.reviewCount,
        responseTimeMins: f.responseTimeMins,
        serviceRadiusKm: f.serviceRadiusKm,
        meetsInPerson: f.meetsInPerson,
        offersRemote: f.offersRemote,
        availabilityJson: JSON.stringify(f.availability),
      },
    });

    const listing = await prisma.serviceListing.create({
      data: {
        freelancerId: profile.id,
        title: f.listing.title,
        category: f.listing.category,
        description: f.listing.description,
        pricingType: f.listing.pricingType,
        basePrice: f.listing.basePrice,
        supportsRecurring: f.listing.supportsRecurring,
        tags: f.listing.tags,
        portfolioUrls: JSON.stringify([
          makeSvgPortfolio(
            f.listing.title,
            f.listing.portfolioColor[0],
            f.listing.portfolioColor[1]
          ),
        ]),
        isActive: true,
      },
    });

    createdListingsByEmail[f.email] = {
      userId: user.id,
      profileId: profile.id,
      listingId: listing.id,
    };

    const seedReviews = [...(f.sampleReviews ?? [])];
    if (!f.isNewSeller) {
      const fillerComments = [
        "Great local session—clear communication and zero hassle.",
        "On time, friendly, and way better value than big studios.",
      ];
      let idx = 0;
      while (seedReviews.length < 3) {
        seedReviews.push({
          reviewerId: idx % 2 === 0 ? reviewerThree.id : reviewerTwo.id,
          rating: 5,
          punctualityRating: 5,
          valueRating: 5,
          comment: fillerComments[idx % fillerComments.length],
        });
        idx++;
      }
    }

    if (seedReviews.length > 0) {
      let ratingSum = 0;
      for (let i = 0; i < seedReviews.length; i++) {
        const rev = seedReviews[i];
        ratingSum += rev.rating;
        const pastBooking = await prisma.booking.create({
          data: {
            clientId: rev.reviewerId,
            freelancerId: user.id,
            listingId: listing.id,
            agreedPrice: f.listing.basePrice,
            scheduledDate: new Date(Date.now() - (i + 7) * 86400000),
            locationNote: `${f.neighborhood} local meetup`,
            isRecurring: false,
            recurrenceRule: RecurrenceRule.NONE,
            status: BookingStatus.COMPLETED,
            paymentMethod: PaymentMethod.PAY_ON_MEET,
            hasReview: true,
          },
        });

        await prisma.review.create({
          data: {
            bookingId: pastBooking.id,
            reviewerId: rev.reviewerId,
            freelancerId: profile.id,
            rating: rev.rating,
            punctualityRating: rev.punctualityRating,
            valueRating: rev.valueRating,
            comment: rev.comment,
          },
        });
      }

      await prisma.freelancerProfile.update({
        where: { id: profile.id },
        data: {
          avgRating: Math.round((ratingSum / seedReviews.length) * 10) / 10,
          reviewCount: seedReviews.length,
        },
      });
    }
  }

  console.log("Seeding sample conversations with M3 read receipts and Quote Card...");
  const arjun = createdListingsByEmail["freelancer@demo.com"];
  const meera = createdListingsByEmail["newhobbyist@demo.com"];
  const ananya = createdListingsByEmail["ananya.piano@demo.com"];
  const vikram = createdListingsByEmail["vikram.bikes@demo.com"];
  const farhan = createdListingsByEmail["farhan.tech@demo.com"];

  const conv1 = await prisma.conversation.create({
    data: {
      clientId: demoClient.id,
      freelancerId: arjun.userId,
      listingId: arjun.listingId,
    },
  });

  const twoHoursAgo = new Date(Date.now() - 2 * 3600 * 1000);
  const ninetyMinsAgo = new Date(Date.now() - 90 * 60 * 1000);
  const eightyMinsAgo = new Date(Date.now() - 80 * 60 * 1000);

  await prisma.message.createMany({
    data: [
      {
        conversationId: conv1.id,
        senderId: demoClient.id,
        content:
          "Hi Arjun! I live near Jamia Nagar and want to pick up fingerstyle acoustic guitar on Saturday evenings. Do you have a spare guitar for session 1?",
        type: MessageType.TEXT,
        isRead: true,
        readAt: ninetyMinsAgo,
        createdAt: twoHoursAgo,
      },
      {
        conversationId: conv1.id,
        senderId: arjun.userId,
        content:
          "Hey Aarav! Yes, I keep a Yamaha FG800 spare ready. Since you are right next door from Zakir Nagar, I can offer a neighbor weekly rate too.",
        type: MessageType.TEXT,
        isRead: true,
        readAt: eightyMinsAgo,
        createdAt: ninetyMinsAgo,
      },
      {
        conversationId: conv1.id,
        senderId: arjun.userId,
        content:
          "Weekly 60-min Acoustic Guitar Fingerpicking session near Zakir Nagar / Jamia Nagar.",
        type: MessageType.QUOTE_CARD,
        quotePrice: 440,
        quoteFrequency: QuoteFrequency.WEEKLY,
        quoteStatus: QuoteStatus.PENDING,
        isRead: false,
        createdAt: eightyMinsAgo,
      },
    ],
  });

  const conv2 = await prisma.conversation.create({
    data: {
      clientId: demoClient.id,
      freelancerId: meera.userId,
      listingId: meera.listingId,
    },
  });

  await prisma.message.createMany({
    data: [
      {
        conversationId: conv2.id,
        senderId: demoClient.id,
        content:
          "Hi Meera! Can you bake a small rosemary olive-oil sourdough loaf for Sunday brunch?",
        type: MessageType.TEXT,
        isRead: true,
        readAt: ninetyMinsAgo,
        createdAt: twoHoursAgo,
      },
      {
        conversationId: conv2.id,
        senderId: meera.userId,
        content:
          "Would love to! My Saturday night batch goes into the Dutch oven at 7 AM Sunday—happy to drop it near Jamia Millia or Okhla Vihar Metro.",
        type: MessageType.TEXT,
        isRead: false,
        createdAt: new Date(Date.now() - 25 * 60 * 1000),
      },
    ],
  });

  console.log("Seeding sample bookings...");
  await prisma.booking.create({
    data: {
      clientId: demoClient.id,
      freelancerId: ananya.userId,
      listingId: ananya.listingId,
      agreedPrice: 500,
      scheduledDate: new Date(Date.now() + 3 * 86400000),
      locationNote: "Ananya's studio near Jamia Millia Islamia Metro",
      isRecurring: true,
      recurrenceRule: RecurrenceRule.WEEKLY,
      status: BookingStatus.CONFIRMED,
      paymentMethod: PaymentMethod.PAY_ON_MEET,
      hasReview: false,
    },
  });

  await prisma.booking.create({
    data: {
      clientId: demoClient.id,
      freelancerId: vikram.userId,
      listingId: vikram.listingId,
      agreedPrice: 420,
      scheduledDate: new Date(Date.now() + 5 * 86400000),
      locationNote: "Main Gate, Jamia Nagar / Batla House crossing",
      isRecurring: false,
      recurrenceRule: RecurrenceRule.NONE,
      status: BookingStatus.PENDING,
      paymentMethod: PaymentMethod.UPI_DIRECT,
      hasReview: false,
    },
  });

  await prisma.booking.create({
    data: {
      clientId: demoClient.id,
      freelancerId: farhan.userId,
      listingId: farhan.listingId,
      agreedPrice: 550,
      scheduledDate: new Date(Date.now() - 4 * 86400000),
      locationNote: "Satyam Complex café, Nehru Place",
      isRecurring: false,
      recurrenceRule: RecurrenceRule.NONE,
      status: BookingStatus.COMPLETED,
      paymentMethod: PaymentMethod.PAY_ON_MEET,
      hasReview: false,
    },
  });

  console.log("Seeding open LocalRequests in Jamia Nagar & Okhla...");
  await prisma.localRequest.createMany({
    data: [
      {
        clientId: demoClient.id,
        category: "Music & Lessons",
        title: "Looking for a weekend Tabla or Cajon percussionist for casual jam",
        description:
          "Acoustic duo in Jamia Nagar looking for a hobbyist percussionist to practice 1 hour on Sunday mornings and teach basic rhythms.",
        budgetMax: 500,
        neighborhood: "Jamia Nagar",
        latitude: 28.5621,
        longitude: 77.2801,
        radiusKm: 4,
        status: RequestStatus.OPEN,
      },
      {
        clientId: reviewerTwo.id,
        category: "Home & Repair",
        title: "Help mounting 3 floating wooden bookshelves & cable tidying",
        description:
          "Need someone nearby in Okhla Vihar with a masonry drill bit and spirit level to cleanly mount three light pine shelves.",
        budgetMax: 600,
        neighborhood: "Okhla Vihar",
        latitude: 28.5644,
        longitude: 77.2917,
        radiusKm: 5,
        status: RequestStatus.OPEN,
      },
      {
        clientId: reviewerThree.id,
        category: "Creative & Design",
        title: "Quick hand-drawn menu chalk lettering for weekend café pop-up",
        description:
          "Hosting a Saturday morning coffee stall in New Friends Colony and need clean chalkboard typography on a 2x3 ft board.",
        budgetMax: 900,
        neighborhood: "New Friends Colony",
        latitude: 28.5672,
        longitude: 77.2698,
        radiusKm: 5,
        status: RequestStatus.OPEN,
      },
    ],
  });

  console.log("Seed completed successfully!");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
