# Drafts for Approval: 015-seo-lead-growth

**Purpose**: Copy and settings the product owner approves before release.
Mark each section **Approved**, or edit it in place and mark it
**Approved with edits**. Nothing here is live until it is implemented.
**Created**: 2026-12-21
**Status**: All drafts approved by the product owner on 2026-12-21.
**Feature**: [spec.md](spec.md)

**Open questions** (answer inline):
1. **General services page.** It offers sympathy arrangements, birthdays and
   floral subscriptions, but the business takes weddings and events only.
   Choose one:
   - [x] Keep those services. The page stays; Draft 1 keeps them in its title.
   - [ ] Remove them. The page becomes "Events & Celebrations" (Draft 1
     alternative), and the copy change becomes a follow-up task.
2. **Mention Hope Valley.** The drafts say "based in Hope Valley" (town
   only, no street). It is a strong local signal for South County searches.
   OK? ☒ Yes ☐ No, say "South County studio" instead.

---

## Draft 1: Page titles and descriptions (B1, B2)

Titles stay under 60 characters and descriptions under 160, so Google shows
them in full. Only pages that change are listed.

| Page | Current title | Proposed title | Proposed description |
|---|---|---|---|
| `/services/weddings/` | Wedding Florist Services \| Floral Design & Event Styling *(duplicated with `/services`)* | Rhode Island Wedding Florist Services \| Black Begonia | Bouquets, ceremony arches, centerpieces and installations for Newport, Watch Hill and South County weddings. Custom designs from a Rhode Island studio. |
| `/services/general/` | Event Florals, Subscriptions & Custom Arrangements \| Black Begonia Florals *(74 chars, cut off)* | Event Flowers & Custom Arrangements \| Black Begonia | Flowers for showers, rehearsal dinners, corporate events and celebrations across Rhode Island and coastal Connecticut, designed in our studio. |
| `/locations/` | Locations We Serve \| Rhode Island & New England Wedding Florist | Wedding Florist in Newport, Watch Hill & Rhode Island | Black Begonia designs wedding flowers across Newport County, South County and coastal Connecticut. See the towns and venues we serve. |
| `/workshops/` | Floral Workshops \| Black Begonia Florals *(description only 80 chars)* | Floral Design Workshops in Rhode Island \| Black Begonia | Hands-on floral workshops with Becca Shappy: seasonal arrangements, wreaths and design basics in a small, relaxed group. See upcoming dates. |
| `/inquiries/` | Contact Black Begonia Florals \| Book Your Wedding Consultation | Check Your Wedding Date \| Black Begonia Florals | Tell us about your wedding or event and Becca will follow up to check availability and plan a consultation. Serving Rhode Island and coastal CT. |
| `/locations/newport-ri-wedding-florist/` | Newport RI Wedding Florist \| Black Begonia Florals | Newport RI Wedding Florist \| Black Begonia Florals *(no change)* | Wedding flowers for Newport mansions, harbor resorts and oceanfront estates. See real Newport weddings and check your date with Black Begonia. |
| `/locations/watch-hill-ri-wedding-florist/` | *(unchanged title)* | *(no change)* | Wedding florals for Ocean House and Watch Hill's seaside celebrations, from a studio minutes away. See a real Watch Hill wedding. |
| `/locations/westerly-ri-wedding-florist/` | *(unchanged title)* | *(no change)* | Westerly wedding flowers from a South County studio: inns, taverns and seaside estates. See real Westerly weddings and check your date. |
| `/locations/narragansett-ri-wedding-florist/` | *(unchanged title)* | *(no change)* | Coastal wedding flowers for Narragansett beach clubs, towers and oceanfront tents, designed in South County. Check your date with Black Begonia. |
| `/locations/south-kingstown-ri-wedding-florist/` | *(unchanged title)* | *(no change)* | Wedding flowers for South Kingstown farms, barns and seaside venues, from a studio just down the road. Check your date with Black Begonia. |

**Notes**
- `/services` has no page of its own (no route), so its duplicate title
  entry will be removed from the site's title list. Nothing changes for
  visitors.
- Location titles already work. Their descriptions were all "Black Begonia
  Florals is a … wedding florist creating …", near-duplicates of each other,
  which is what Google penalizes. The new ones differ by town and venue.
- The Newport description stays at 160 characters or fewer; it will be trimmed
  if needed during implementation.

Approval: ☒ Approved (2026-12-21)

---

## Draft 1b: Trimmed descriptions (B1, found during T020)

Three descriptions written before spec 015 run past 160 characters, so Google
cuts them off. Same message, shorter. Boston stays as is otherwise (C4).

| Page | Current (length) | Proposed (length) |
|---|---|---|
| `/portfolio/` | Explore Black Begonia Florals portfolio of custom wedding flowers: bridal bouquets, ceremony arches, reception centerpieces & event florals throughout New England. (163) | Real weddings by Black Begonia Florals: bridal bouquets, ceremony arches and reception centerpieces from Newport, Watch Hill and across New England. (148) |
| `/locations/providence-ri-wedding-florist/` | Black Begonia Florals is a Providence RI wedding florist creating refined bouquets, ceremony flowers, and reception florals for city weddings and elegant events. (161) | Black Begonia Florals is a Providence RI wedding florist creating refined bouquets, ceremony flowers and reception florals for city weddings and events. (152) |
| `/locations/boston-ma-wedding-florist/` | Black Begonia Florals is a Boston MA wedding florist creating elegant bouquets, ceremony flowers, and refined reception florals for Massachusetts and New England weddings. (171) | Black Begonia Florals is a Boston MA wedding florist creating elegant bouquets, ceremony flowers and refined reception florals for New England weddings. (152) |

Approval: ☒ Approved (2026-12-21)

---

## Draft 2: Featured galleries on location pages (B3, C3)

Each gallery's town comes from its existing `venue` field in Supabase. A
featured gallery shows on the location page as a card, and the gallery page
links back with "More [Town] weddings".

| Location page | Featured galleries |
|---|---|
| Newport | Julianne & James (Newport Harbor Island Resort), Nate & Kirsten (Ocean Cliff), Marie & Brandon (Glen Manor House, Portsmouth, labeled "nearby") |
| Watch Hill | Lindsay & Matt (Ocean House) |
| Westerly | Emily & Tim (Margin Street Inn), Kaeli & Chuck (The Haversham Tavern), Lindsay & Matt (Ocean House, Watch Hill) |
| Narragansett | *None local yet.* Shows "Nearby South County weddings": Kaeli & Chuck, Emily & Tim |
| South Kingstown | *None local yet.* Shows "Nearby South County weddings": Kaeli & Chuck, Lindsay & Matt |
| Bristol | Melanie & Robert (Mount Hope Farm) |
| Mystic, Stonington | Virginia & Eddy (Branford House, Groton, labeled "nearby") |
| Boston, Providence, North Kingstown | No change (C4: no further work) |

Madison & Patrick (Concord MA) and Fizz & Frites (Newburyport MA) stay on
the portfolio page only.

**Data fix, done 2026-12-21**: venue names in Supabase were capitalized
(for example "ocean house, watch hill ri" → "Ocean House, Watch Hill RI"), and
Ocean Cliff gained "RI". Earlier values are recorded in
[validation.md](validation.md).

Approval: ☒ Approved (2026-12-21)

---

## Draft 3: Location page copy (C3)

**Becca to confirm**: service claims (delivery, setup, reception flips,
breakdown, travel), the booking lead time, and the flower names in Draft 4.
Edit anything that is not how you work.

Same page layout as today. Only the text fields change. The "Recent weddings"
section comes from Draft 2. Venue lists name only venues where Black Begonia
has a published wedding; other entries are kinds of setting, so no page claims
work that has not been done.

### Newport

- **Intro heading**: Wedding Flowers for Newport's Mansions, Harbors and Cliffs
- **Intro**: Newport weddings have a scale all their own: Gilded Age ballrooms, harborfront lawns, and ceremonies set against the open Atlantic. Black Begonia Florals designs bouquets, ceremony pieces and reception florals that hold their own in those settings without losing the soft, garden-gathered feel couples come to us for.
- **Why heading**: Designing for a Newport Wedding
- **Why, paragraph 1**: Newport venues reward florals with structure. Grand rooms need height and presence at the tables; oceanfront ceremonies need arrangements built to stand up to the wind off the water. We plan each installation around the space, the season and the light, so it looks as intentional in the last photo of the night as in the first.
- **Why, paragraph 2**: Our studio is in South County, an easy drive across the bridges, so we handle Newport deliveries, setup and breakdown ourselves. We have designed weddings at Newport Harbor Island Resort, at Ocean Cliff, and across the bay at Glen Manor House in Portsmouth.
- **Venues heading**: Newport Settings We Design For
- **Venue list**: Newport Harbor Island Resort · Ocean Cliff · Glen Manor House, Portsmouth · Gilded Age mansions and private estates · Tented waterfront receptions
- **FAQ**:
  - *Do you travel to Newport for setup and breakdown?* Yes. Delivery, ceremony setup, reception flips and end-of-night breakdown are all handled by our team.
  - *Can you design for windy, outdoor ceremonies?* Yes. Ceremony pieces for open waterfront sites are weighted and secured, and we plan bloom choices around the heat and wind.
  - *Do you work with Newport venue coordinators and planners?* Always. We coordinate load-in times, venue rules and timelines directly with your planner or venue team.
- **CTA heading**: Planning a Newport Wedding?
- **CTA text**: Tell us your date and venue, and Becca will follow up with availability and next steps for a design consultation.

### Watch Hill

- **Intro heading**: Seaside Wedding Florals for Watch Hill
- **Intro**: Watch Hill weddings are about the view: the Victorian hotels on the hill, the lighthouse point and the long summer light over Little Narragansett Bay. We design wedding flowers that sit naturally in that setting: airy, romantic and refined.
- **Why heading**: A Local Studio for Watch Hill Weddings
- **Why, paragraph 1**: Our studio is a short drive from Watch Hill, so flowers arrive fresh, and we can be on site early for setup and back for breakdown without the travel charges of an out-of-state team.
- **Why, paragraph 2**: We have designed for weddings at Ocean House and know the rhythm of a Watch Hill weekend, from welcome parties in Westerly to beachside ceremonies and ballroom receptions.
- **Venues heading**: Watch Hill Settings We Design For
- **Venue list**: Ocean House · Seaside ceremonies on the Watch Hill shoreline · Private estates and summer homes · Welcome parties and rehearsal dinners in nearby Westerly
- **FAQ**:
  - *Have you designed weddings at Ocean House?* Yes. You can see Lindsay & Matt's Ocean House wedding in our portfolio.
  - *Do you help with welcome parties and rehearsal dinners too?* Yes. Many Watch Hill couples have us design the whole weekend so the florals feel connected from start to finish.
  - *How far ahead should we book?* Summer Saturdays in Watch Hill fill early, often [Becca: typical lead time] ahead. Reach out as soon as your venue is set.
- **CTA heading**: Getting Married in Watch Hill?
- **CTA text**: Share your date and plans, and Becca will be in touch about availability.

### Westerly

- **Intro heading**: Westerly Wedding Flowers from a South County Studio
- **Intro**: From downtown inns to Misquamicut's beaches and the estates of Watch Hill, Westerly has some of the most varied wedding settings in Rhode Island. Black Begonia Florals designs for all of them from our nearby studio.
- **Why heading**: Why Westerly Couples Work with Us
- **Why, paragraph 1**: Being close by means more than easy delivery. We know these venues, their timelines and their rooms, and we can design arrangements that fit an intimate inn as well as a large tented reception.
- **Why, paragraph 2**: We have designed weddings at the Margin Street Inn, The Haversham Tavern and Ocean House, each with its own palette, from soft whites and blues to rich autumn tones.
- **Venues heading**: Westerly Settings We Design For
- **Venue list**: Margin Street Inn · The Haversham Tavern · Ocean House, Watch Hill · Misquamicut and beachside celebrations · Private homes and tented receptions
- **FAQ**:
  - *Are you local to Westerly?* Yes. Our studio is in nearby Hope Valley, so Westerly weddings are close to home for us.
  - *Do you design for smaller weddings and elopements?* Yes. We design for celebrations of every size, from intimate inn weddings to full-weekend events.
  - *Can we see Westerly weddings you've designed?* Yes. See Emily & Tim at the Margin Street Inn and Kaeli & Chuck at The Haversham Tavern below.
- **CTA heading**: Planning a Westerly Wedding?
- **CTA text**: Tell us about your day, and Becca will follow up with availability and next steps.

### Narragansett

- **Intro heading**: Coastal Wedding Flowers for Narragansett
- **Intro**: Narragansett weddings come with salt air built in: ceremonies by the Towers, receptions overlooking the town beach, and tented celebrations along Ocean Road. We design wedding florals that feel relaxed and coastal while still looking polished in every photo.
- **Why heading**: A South County Florist for Narragansett Weddings
- **Why, paragraph 1**: Narragansett is part of our home region. Our studio is close by in South County, which keeps flowers fresh and setup simple, whether the celebration is at a beach club, a seaside venue or a family home.
- **Why, paragraph 2**: We design with the coast in mind: blooms that hold up in sun and sea breeze, and arrangements scaled for open-air ceremonies and tented receptions.
- **Venues heading**: Narragansett Settings We Design For
- **Venue list**: Oceanfront ceremonies and beach clubs · Historic seaside venues near the Towers · Tented receptions along Ocean Road · Private homes and backyard celebrations
- **FAQ**:
  - *Do you design for beach and oceanfront ceremonies?* Yes. Ceremony pieces are built and secured for wind and sand, with bloom choices planned around summer heat.
  - *Are you local to Narragansett?* Yes. We are based in South County, a short drive away.
  - *Do you offer full setup and breakdown?* Yes. Our team delivers, sets up and breaks down so you and your family don't have to.
- **CTA heading**: Planning a Narragansett Wedding?
- **CTA text**: Share your date and venue, and Becca will be in touch about availability.

### South Kingstown

- **Intro heading**: Wedding Flowers for South Kingstown Farms, Barns and Shorelines
- **Intro**: South Kingstown weddings range from rustic farms and barns to saltwater ponds and beachside celebrations in Matunuck and Wakefield. Black Begonia Florals designs natural, garden-inspired florals that suit every one of those settings.
- **Why heading**: Your Neighborhood Wedding Florist
- **Why, paragraph 1**: South Kingstown is close to home for our studio. That means fresher flowers, flexible delivery times, and a florist who knows the area's venues and seasons.
- **Why, paragraph 2**: We love the mix of settings here. A barn reception might call for lush, overflowing tables, a pond-side ceremony for something airy and wild, and we design each one to fit the place.
- **Venues heading**: South Kingstown Settings We Design For
- **Venue list**: Farm and barn venues · Pond-side and waterfront ceremonies · Beachside celebrations in Matunuck · Private homes and tented receptions in Wakefield and Kingston
- **FAQ**:
  - *Do you design for barn and farm weddings?* Yes. Lush, garden-style florals are a natural fit for barns, farms and outdoor receptions.
  - *Are you local to South Kingstown?* Yes. Our studio is nearby in Hope Valley.
  - *Can you work within venue rules for open flames or installations?* Yes. We confirm venue guidelines in advance and plan candles and installations to match.
- **CTA heading**: Planning a South Kingstown Wedding?
- **CTA text**: Tell us about your celebration, and Becca will follow up with availability.

Approval: ☒ Approved (2026-12-21)

---

## Draft 4: Image alt text (B4)

**Rule for the site (code)**: when an image has no alt text, show
`Wedding flowers at [Venue], [Town] by Black Begonia Florals` instead of the
couple's names. This immediately improves all ~600 images without any data
entry. The two galleries with placeholder text ("…gallery image 1") get the
same treatment.

**Cover photos** (shown on the portfolio page and in link previews). Written
from the actual photos:

| Gallery | Proposed cover alt text |
|---|---|
| Emily & Tim | Bride carrying a white garden rose bouquet with blue accents through a ribbon-wand send-off at the Margin Street Inn, Westerly RI |
| Julianne & James | Cascading red and pink rose bouquet with eucalyptus at Newport Harbor Island Resort, Newport RI |
| Lindsay & Matt | Blush peony bridal bouquet on the boardwalk at Ocean House, Watch Hill RI |
| Kaeli & Chuck | Autumn bridal bouquet of peach roses, burgundy blooms and eucalyptus at The Haversham Tavern, Westerly RI |
| Marie & Brandon | Lavender and blush rose bouquet overlooking the Sakonnet River at Glen Manor House, Portsmouth RI |
| Nate & Kirsten | Pastel garden rose and peony bouquet on the cliffs at Ocean Cliff, Newport RI |
| Virginia & Eddy | All-greenery bridal bouquet on the oceanfront lawn at Branford House, Groton CT |
| Melanie & Robert | Coral dahlia, ranunculus and zinnia bridal bouquet at Mount Hope Farm, Bristol RI |

**For Becca, going forward**: about 125 characters at most; say what the
flowers are, then where. No "image of" and no keyword lists. Writing alt text
for the first 6–8 photos of each gallery is enough; the rule above covers the
rest.

Approval: ☒ Approved (2026-12-21)

---

## Draft 5: Service areas (D1, E1)

The site's business details and the Business Profile's service areas must
match. Google allows up to 20 areas and suggests a drive of 2 hours at most.

**Proposed list** (16):
- **Newport County**: Newport, Middletown, Portsmouth, Jamestown
- **Washington County**: Westerly (incl. Watch Hill), Charlestown, South
  Kingstown, Narragansett, North Kingstown, Hopkinton (incl. Hope Valley)
- **Elsewhere in RI**: Bristol, Providence
- **Connecticut**: Stonington (incl. Mystic), Groton, Old Lyme
- **Massachusetts**: Boston *(kept because the page stays, per C4)*

**Removed from the site's current list**: New York, Maine, New Hampshire,
Vermont and "New England" (too broad for a service area).

**Also removed**: the street address, "23 Gilman Rd", from the site's
business details. Town, state and ZIP stay hidden in the Business Profile
too.

Approval: ☒ Approved (2026-12-21)

---

## Draft 6: Outreach templates (E4, E5)

### Venue preferred-vendor request

> **Subject**: Florist for [Venue]'s preferred vendor list
>
> Hi [Name],
>
> I'm Becca, the designer behind Black Begonia Florals, a wedding and event
> florist based in Hope Valley. I'd love to be considered for [Venue]'s
> preferred vendor list.
>
> I've designed weddings across Newport and South County, including Ocean
> House, the Margin Street Inn and Newport Harbor Island Resort, and I know
> how much smoother a day goes when the florist respects the venue's
> timeline and rules. A few recent weddings: [gallery link].
>
> I'd be happy to drop by with arrangements for your tasting room or a
> walkthrough, or to send anything you need for your list (insurance
> certificate, references). Thanks for considering us!
>
> Becca Shappy
> Black Begonia Florals · [phone] · blackbegoniaflorals.com

### Vendor credit request (photographers and planners)

> **Subject**: Flowers credit for [Couple]'s wedding
>
> Hi [Name],
>
> It was a joy working alongside you at [Couple]'s wedding at [Venue]! If
> you blog or share the gallery, would you credit the florals to Black
> Begonia Florals and link to
> https://blackbegoniaflorals.com/portfolio/[slug]/ ? It helps couples find
> both of us.
>
> I'm happy to return the favor: I credit and link photographers on every
> gallery on our site.
>
> Thank you!
> Becca

The vendor credit email promises photographer credits. Several gallery
descriptions already credit the photographer, but not all of them. The
"I'm happy to return the favor" line can be cut if that promise is not
wanted.

Approval: ☒ Approved (2026-12-21)

---

## Draft 7: Campaign tag convention (F3)

Lowercase, never changed once live.

| Where the link lives | URL |
|---|---|
| Business Profile website button | `/?utm_source=google&utm_medium=organic&utm_campaign=gbp` |
| Instagram bio | `/?utm_source=instagram&utm_medium=social&utm_campaign=bio` |
| Facebook page button | `/?utm_source=facebook&utm_medium=social&utm_campaign=page` |
| Meta ads | `…?utm_source=facebook&utm_medium=paid_social&utm_campaign=<ad set name>` |
| Email signature and thank-you emails | `/?utm_source=email&utm_medium=email&utm_campaign=signature` |
| Vendor and venue links (E4, E5) | Leave untagged. Their referring site already identifies them. |

**Allowed `utm_medium` values**: organic, social, paid_social, email, referral.

Approval: ☒ Approved (2026-12-21)
