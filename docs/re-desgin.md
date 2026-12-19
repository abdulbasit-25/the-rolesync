# CareerMatch — Premium Product UI/UX Redesign & Animation System

Act as a senior product designer, creative frontend engineer, and motion-design specialist.

Your task is to transform the existing **CareerMatch** application into a distinctive, premium-quality career intelligence platform. The goal is to make it look and feel like a carefully art-directed software product rather than another generic AI-generated dashboard.

This is a redesign and refinement of an existing working application, NOT a request to rebuild it from scratch.

## 1. First Understand the Existing Product

Before making changes:

- Inspect the entire project structure and existing components.
- Understand the current routing, state management, API integration, data models, and styling system.
- Identify the existing pages: Home, Analyzer, Discover Jobs, and Dashboard.
- Preserve the résumé analyzer, Jooble integration, job recommendations, compatibility scoring, saved jobs, application tracking, and dashboard functionality.
- Preserve all existing working features and backend integrations.
- Identify reusable components and avoid unnecessary duplication.
- Do not replace working functionality with static mockups or placeholder data.

The final result must remain a functional application.

## 2. Design Philosophy: Avoid the Generic AI Website Look

Strictly avoid these 20 common design mistakes:

1. No arrow characters (→, ↗, ›) inside buttons or links.
2. No interpuncts (·) as visual separators. Use normal spacing and sentences.
3. No small uppercase eyebrow labels above headings.
4. No cream or beige page backgrounds.
5. Do not italicize individual words in headlines for emphasis.
6. No sparkle icons or decorative AI-themed symbols.
7. Do not wrap every element in a bordered card. Use spacing, alignment, and visual hierarchy.
8. Avoid decorative words such as "quiet", "calm", and "effortless".
9. No artificial 01 / 02 / 03 section numbering.
10. No pulsing green live-status dots.
11. No blurred glow blobs, gradient orbs, or floating decorative backgrounds.
12. Use one consistent type family throughout the interface. Avoid mixing unrelated display fonts.
13. No coloured left-border bars on quotes or callouts.
14. No generic three-column icon-card sections.
15. No badge pills floating above headlines.
16. Do not use the word "real" as meaningless emphasis.
17. Never invent statistics, user counts, success rates, or performance metrics.
18. Avoid disconnected two-word headings and generic marketing slogans.
19. No repetitive fade-up-on-scroll animation across every section.
20. No dithered or halftone photo effects.

The design should communicate precision, intelligence, reliability, and technical sophistication.

## 3. Brand Colour System Using the Golden Ratio

Create a coherent four-colour palette using the golden-angle colour relationship.

Start by selecting one primary brand colour that suits CareerMatch.

Use this mathematical approach:

- Main: The primary brand colour.
- Accent: Rotate the primary hue by approximately 137.5 degrees and use high brightness.
- Light shade: Return to the primary hue, reduce saturation by approximately 61.8%, and use 81% brightness.
- Dark shade: Use approximately 38.2% of the primary colour's brightness.

Treat these values as a design-generation method, not an inflexible requirement. Adjust saturation and contrast where necessary to maintain accessibility and readability.

Use the resulting palette consistently across:

- Primary buttons
- Interactive states
- Navigation
- Compatibility indicators
- Charts
- Focus states
- Data visualizations
- Section backgrounds where appropriate

Do not introduce random additional accent colours.

Use a restrained visual system with a clear primary colour, one accent, neutral surfaces, and strong contrast.

## 4. Hero Section: Build a Distinctive First Impression

The homepage hero should feel like a premium software product presentation.

Build it in this order:

1. Make the CareerMatch wordmark or product name visually dominant, using one bold typeface and large typography.
2. Place a carefully designed product-interface composition in front of or overlapping the headline.
3. Use directional lighting, natural depth, and grounded shadows. Do not use artificial glow effects.
4. Arrange supporting product information on a strict 12-column grid.
5. Keep the composition spacious, with approximately 60% visual breathing room where practical.
6. Group the primary controls into one compact, visually coherent interaction area.
7. Use restrained motion: a subtle product float or a single light sweep, not continuous animation everywhere.

For CareerMatch, the hero should showcase the actual application interface rather than an unrelated stock photograph.

Show a compelling representation of the résumé analyzer, job compatibility results, or job discovery experience.

The product itself should be the visual centerpiece.

### Layering example

Use the following concept where appropriate:

```css
.hero-title {
  font-size: clamp(5rem, 15vw, 11rem);
  position: relative;
  z-index: 1;
}

.hero-product {
  position: relative;
  z-index: 2;
}
```

Adapt the sizing and positioning to CareerMatch's actual content and responsive layout.

## 5. Build the Rest of the Website With Editorial Layout Principles

Maintain one cohesive visual language across the homepage and product pages.

Use:

- A strict 12-column grid on desktop.
- Asymmetric 7/5 and 4/8 content splits.
- Generous vertical spacing, approximately 140–200px between major homepage sections on large screens where appropriate.
- Two primary text colours: main text and muted supporting text.
- Consistent alignment and spacing.
- Clear typography hierarchy.
- Responsive layouts that work naturally on smaller screens.

Avoid repetitive sections made from identical cards.

### Homepage structure

Build the homepage in this sequence:

**A. Thesis section**

Introduce CareerMatch with one strong, meaningful sentence explaining what the product does.

Use large typography and generous whitespace.

**B. Product dissection**

Create a split layout with the actual product interface pinned on one side and three short explanatory chapters on the other.

As users scroll, highlight the relevant product functionality using subtle lines or restrained transitions.

The chapters should explain:

- Understand your résumé.
- Discover relevant opportunities.
- Track your career progress.

**C. Product-detail showcase**

Use a large, edge-to-edge product-interface visual.

Show the résumé analysis, job compatibility breakdown, or Discover Jobs interface.

Avoid unnecessary captions and decorative containers.

**D. Feature explanations**

Use asymmetric layouts to demonstrate actual features:

- Résumé analysis
- Skill matching
- Job recommendations
- Missing-skill identification
- Saved jobs
- Application tracking

Each feature should be accompanied by a genuine interface screenshot, product composition, or functional demonstration.

Do not invent performance metrics.

**E. Technical specifications**

If technical information is displayed, use a clean horizontal-rule table rather than statistic cards.

Show only verified details about supported file formats, job sources, functionality, and integrations.

**F. Social proof**

Only include genuine testimonials or verified user feedback.

If none exists, omit this section rather than inventing reviews, names, ratings, or quotations.

**G. Conversion section**

Finish with a strong call to action that directs users into the actual product.

Use one prominent button and concise supporting text.

Avoid unnecessary newsletter forms, link columns, and decorative elements.

## 6. Apply the Design to the Actual Product Interface

Do not focus exclusively on the homepage.

The Analyzer, Discover Jobs, and Dashboard must feel like parts of the same premium application.

### Analyzer

Improve:

- Résumé upload area
- Extracted résumé text review
- Job-description input
- Analysis progress state
- Compatibility score presentation
- Matched and missing skills
- Results hierarchy
- Error and empty states

Make the experience intuitive and visually polished.

### Discover Jobs

Improve:

- Search and location filters
- Job result layout
- Compatibility score visualization
- Matched and missing skill presentation
- Job descriptions
- Save-job interactions
- Application status tracking
- Loading, empty, and error states

Make compatibility scores informative without suggesting they represent the probability of getting hired.

### Dashboard

Improve:

- Career overview
- Discovered jobs
- Strong matches
- Saved jobs
- Application tracking
- Top skill categories
- Frequently missing skills

Use actual application data. Do not introduce fabricated charts, statistics, or achievements.

## 7. Animation Principles: Make the Interface Feel Alive

Use the following ten animation principles selectively.

**1. Squash and Stretch**

Use subtle scale changes on interactive elements to make interactions feel responsive.

**2. Anticipation**

Introduce small preparatory movements before important interactions, such as opening a panel or displaying results.

**3. Staging the Focus**

Use motion and visual hierarchy to guide attention toward the most important element.

**4. Pose to Pose**

Define intentional start and end states for transitions instead of relying on random continuous movement.

**5. Follow Through**

Allow secondary elements to finish moving slightly after the primary interaction.

**6. Slow In, Slow Out**

Use natural easing curves for panels, menus, and transitions.

**7. Moving in Arcs**

Where appropriate, use subtle curved movement for floating interface elements or decorative product demonstrations.

**8. Secondary Action**

Use supporting animations that reinforce the primary interaction without distracting from it.

**9. Snappy Timing**

Keep routine interface interactions fast. Use longer transitions only when they serve a clear purpose.

**10. Exaggerated Feedback**

Make important actions visually noticeable through controlled feedback, such as successful uploads, saved jobs, or completed analysis.

### Animation restrictions

- Do not animate every section.
- Do not use repetitive fade-up-on-scroll effects.
- Do not animate every text element independently.
- Do not introduce unnecessary particle effects.
- Do not use continuous floating animations across the entire interface.
- Respect `prefers-reduced-motion`.
- Keep animations performant and mobile-friendly.

Motion must communicate meaning, not simply decorate the page.

## 8. Interaction and Micro-Details

Pay attention to details that distinguish a premium product:

- Precise hover states.
- Clear focus indicators.
- Smooth navigation transitions.
- Responsive buttons.
- Thoughtful upload feedback.
- Subtle loading indicators.
- Well-designed dropdowns and modals.
- Clear form validation.
- Consistent border radii.
- Carefully controlled shadows.
- Consistent spacing.
- Keyboard accessibility.

Every interactive element must work.

Do not create visual controls that have no functionality.

## 9. Technical Requirements

- Preserve the existing technology stack.
- Do not unnecessarily migrate frameworks or replace the current architecture.
- Keep the Jooble API key server-side.
- Never expose API credentials in frontend code.
- Preserve `/api/jobs` and existing backend integrations.
- Keep résumé processing functional.
- Preserve localStorage-based saved jobs and application statuses.
- Avoid unnecessary dependencies.
- Ensure responsive design.
- Optimize images, assets, and animations.
- Maintain accessibility and semantic HTML.
- Do not sacrifice functionality for visual appearance.

## 10. Final Quality Audit

Before finishing, inspect the complete application.

Check all 20 design mistakes listed in Section 2.

Check the six hero-design principles.

Check the editorial layout and homepage structure.

Check all ten animation principles.

Then verify:

- Home page works.
- Analyzer works.
- Résumé extraction works.
- Job description input works.
- Analysis results display correctly.
- Discover Jobs works.
- Jooble requests remain server-side.
- Job filtering works.
- Compatibility scores display correctly.
- Jobs can be saved.
- Application statuses can be updated.
- Dashboard reflects actual data.
- Navigation works.
- Mobile layout works.
- No console-breaking errors exist.
- Production build succeeds.
- Existing automated tests continue passing.

Fix any issues discovered during the audit.

Do not claim browser testing, live API verification, or successful deployment unless those actions were actually performed.

## Final Direction

The objective is not to make CareerMatch look more decorated.

The objective is to make it look more intentional.

Create a product with a distinctive visual identity, sophisticated typography, carefully composed layouts, purposeful motion, and an interface that feels designed by an experienced product team.

Every visual decision should serve the product.

**CareerMatch should look like a serious, polished career technology platform, not a generic AI dashboard.**

merge these 3 into one prompt

[10:49 PM, 12/16/2026] Abdul Basit: Want your website to stand out instead of looking like every other AI-generated website? 👀
Start using these 10 animation principles to make your websites feel more premium, interactive and alive!

- Squash & Stretch
- Anticipation / Wind-up
- Staging the Focus
- Pose to Pose
- Follow Through
- Slow In, Slow Out
- Moving in Arcs
- Secondary Action
- Snappy Timing
- Exaggerated Feedback
  [10:49 PM, 12/16/2026] Abdul Basit: One colour in, a full palette out. The golden ratio does the maths 🎨
  Here is the rule, step by step:

1. Main: pick your brand colour (Relay lime, 77°).
2. Accent: subtract 137.5° from its hue, then set brightness to 95%. That gives you the magenta accent.
3. Light shade: back to the main colour, cut saturation by 61.8%, then set brightness to 81%.
4. Dark shade: multiply the main colour's brightness by 0.382.
   Four colours that belong together, with zero guessing.
   💾 Save this for your next build, and follow for more design rules.
   [11:17 AM, 12/17/2026] Abdul Basit: You are designing a product web page. Part 1: avoid these 20 signs that make a page look AI-built:

5. No arrow characters (→ ↗️ ›) inside buttons or links.
6. No interpuncts (·) used as separators. Write normal sentences.
7. No small uppercase eyebrow labels above headings.
8. No cream or beige page backgrounds (#F4F1EA and friends).
9. Do not italicise a single word in a headline for emphasis.
10. No ✨ or sparkle icons anywhere.
11. Do not wrap every item in a bordered card. Group with spacing and alignment.
12. Do not use the word "quiet" (or "calm", "effortless") as decoration.
13. No 01 / 02 / 03 numbering on sections or features.
14. No pulsing green "live" status dots.
15. No blurred glow blobs or gradient orbs behind content.
16. Do not use Instrument Serif for headlines. Use one type family across the page.
17. No coloured left-border bars on quotes or callouts.
18. No row of three icon cards. Show the real product instead.
19. No badge pills above the headline.
20. Do not use the word "real" for emphasis. Use a specific fact.
21. No invented statistics. Only numbers you can source.
22. No strings of two-word sentences in headings or copy.
23. No fade-up-on-scroll animation on every section.
24. No dithered or halftone effects on photos.

Part 2: clean is not premium. Then build the hero in these 6 steps, in order:

1. Set the product name in one bold typeface, scaled edge to edge (about 92% of the viewport width).
2. Float a cutout of the product dead centre over the headline: type behind, product in front.
3. Use one directional key light and a grounded contact shadow under the product. No glows.
4. Pin real specs to the corners on a 12-column grid and keep about 60% of the hero empty.
5. Put every control in one small frosted-glass dock (swatches, price, one button). Nothing else.
6. Save motion for one moment: a slow float and one light sweep on the product. Nothing else animates.

Part 3: then build every section below the hero, in this order, with these 6 tips. Keep one continuous background with no seams or divider bands between sections, a strict 12-column grid, 140 to 200px between sections on desktop, and only two text colours (ink and one muted tone). No eyebrows above headings, no 3-column icon grids, no bordered stat cards, no coloured left borders, no fade-up on every section.

1. Below the hero, open with a one-sentence thesis band (40 to 56px, about 70% empty). Then a 55/45 sticky dissection: the product pinned on one side, three short chapters scrolling past, each lighting its part with a 1px line.
2. Use one full-bleed, edge-to-edge macro of the product's material with a single small corner caption. No headline, no rounded box.
3. Never stack heading, text and photo centred. Use asymmetric 7/5 and 4/8 splits that pair a real close-up photo with one verifiable metric each.
4. Put the specs in a Swiss hairline table: horizontal 1px rules only, mono labels left, real specs right, and footnote every measured number with its test conditions. No stat cards.
5. Set one review as an oversized pull-quote (44 to 52px) with the opening mark hung in the margin and one muted attribution line. No box, no left bar, no stars.
6. End on a quiet conversion strip (price, finish choice, one plain solid button) above an edge-to-edge oversized wordmark. No link columns, no newsletter box.

Z-axis layering for step 2 of part 2:
.hero-title {
font-size: clamp(6rem, 18vw, 12rem);
z-index: 1;
}
.hero-cutout {
position: relative;
z-index: 2; /_ overlaps headline _/
}

Before you finish, check the page against all 20 signs, all 6 steps and the rest-of-page tips, and fix anything that slipped in

# The RoleSync — Complete Product Rebrand & Premium UI/UX Redesign

Act as a senior product designer, brand strategist, and frontend engineer.

Redesign and rebrand the existing CareerMatch application into **The RoleSync**.

Live website: [https://the-rolesync.vercel.app/](https://the-rolesync.vercel.app/)

The new product identity is:

- **Product name:** The RoleSync
- **Brand spelling:** The RoleSync (preserve capitalization)
- **Suggested tagline:** Find your fit. Build your future.
- **Product category:** AI-powered career discovery and job compatibility platform.
  This is a complete product rebrand and visual redesign, not a rebuild from scratch.

## 1. Rename the Entire Application

Replace all user-facing references to CareerMatch with The RoleSync.

Update:

- Website logo and wordmark.
- Browser title and favicon.
- Navigation and page headings.
- Homepage content.
- Analyzer interface.
- Discover Jobs interface.
- Dashboard.
- Loading screens and empty states.
- Error messages and notifications.
- Footer and copyright text.
- README and project documentation.
- PWA metadata and manifest, if present.
- Social sharing metadata and descriptions.
  Use consistent naming everywhere.

Do not rename internal variables, API paths, database fields, or project directories unnecessarily if doing so could break functionality.

## 2. Establish a Distinctive Brand Identity

Build a recognisable visual identity for The RoleSync.

The brand should feel:

- Professional.
- Modern.
- Technically sophisticated.
- Trustworthy.
- Career-focused.
- Premium without being overly decorative.
  Create a coherent colour palette using the golden-angle approach:

1. Select a distinctive primary brand colour.
2. Generate an accent approximately 137.5 degrees away in hue.
3. Create a lighter shade by reducing primary saturation.
4. Create a dark shade using approximately 38.2% of the primary brightness.
   Adjust the resulting colours for contrast and accessibility.

Use the palette consistently across the entire application.

Use one primary typography family and a clear hierarchy. Avoid generic AI gradients, excessive glow, decorative blobs, and unnecessary glassmorphism.

## 3. Redesign the Homepage

Create a distinctive product-focused homepage.

The hero should communicate what The RoleSync actually does.

Showcase the actual application interface:

- Résumé analysis.
- Job compatibility.
- Skill matching.
- Job discovery.
- Career progress.
  Use large, confident typography and a carefully composed product-interface visual.

Avoid generic stock photography and fabricated statistics.

Below the hero, introduce:

1. A concise product thesis.
2. How résumé intelligence works.
3. How job recommendations work.
4. How users track applications.
5. Genuine product-interface demonstrations.
6. A strong call to action.
   Use asymmetric layouts, a 12-column desktop grid, intentional whitespace, and responsive composition.

## 4. Apply the Design Across Every Page

Redesign all existing pages, not just the homepage.

**Home:** Product introduction and conversion.

**Analyzer:** Résumé upload, extracted-text review, job-description input, analysis progress, compatibility results, matched skills, and missing skills.

**Discover Jobs:** Jooble-powered job discovery, search filters, location, job cards, compatibility scores, recommendations, and saved jobs.

**Dashboard:** Discovered jobs, strong matches, saved jobs, application statuses, top skill categories, and missing skills.

All pages must share one consistent design system.

## 5. Animation and Interaction

Use purposeful animation based on these principles:

- Squash and stretch.
- Anticipation.
- Staging the focus.
- Pose to pose.
- Follow through.
- Slow in, slow out.
- Moving in arcs.
- Secondary action.
- Snappy timing.
- Exaggerated feedback.
  Apply them selectively to meaningful interactions.

Use subtle transitions, responsive hover states, upload feedback, saved-job confirmation, and polished navigation.

Avoid animating every section or using repetitive fade-up-on-scroll effects.

Respect reduced-motion preferences.

## 6. Avoid Generic AI Website Patterns

Do not use:

- Arrow characters inside buttons.
- Interpunct separators.
- Small uppercase eyebrow labels.
- Cream or beige backgrounds.
- Individual italicised headline words.
- Sparkle icons.
- Excessive bordered cards.
- Decorative section numbering.
- Pulsing green status dots.
- Blurred glow blobs.
- Unrelated font combinations.
- Coloured left-border callouts.
- Generic three-icon feature grids.
- Invented statistics or testimonials.
- Repetitive scroll animations.
  Use spacing, typography, alignment, and actual product visuals to establish hierarchy.

## 7. Preserve Existing Functionality

This is critical.

Do not break or remove:

- Résumé upload and extraction.
- PDF and TXT support.
- Job-description analysis.
- Compatibility scoring.
- Matched and missing skills.
- Jooble API integration.
- Server-side `/api/jobs` endpoint.
- Career-profile extraction.
- Job recommendation ranking.
- Job search filters.
- Saved jobs.
- Application-status tracking.
- Dashboard calculations.
- Existing localStorage functionality.
  Keep the Jooble API key server-side. Never expose credentials in frontend code or documentation.

Do not replace working functionality with mock data.

## 8. Final Validation

After implementation:

- Search the entire project for remaining CareerMatch branding.
- Verify all pages use The RoleSync.
- Test navigation and responsive layouts.
- Test résumé upload and analysis.
- Test job discovery and filtering.
- Test saved jobs and application tracking.
- Verify dashboard calculations.
- Run all existing automated tests.
- Run the production build.
- Check for console errors.
- Verify the production bundle contains no API secrets.
  Do not claim that live API connectivity, browser testing, or deployment was verified unless actually tested.

## Final Objective

Transform the existing application into **The RoleSync**, a polished, distinctive career technology product.

It should not look like a template, generic AI dashboard, or ordinary ATS checker.

It should feel like a complete career platform with a recognisable brand, thoughtful interactions, excellent usability, and a consistent premium design language.

Preserve the existing working product while upgrading its identity and experience. #attachment:Untitled-1
