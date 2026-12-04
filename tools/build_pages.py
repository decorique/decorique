#!/usr/bin/env python3
"""Builds the service and area pages and the sitemap from one template.

Run from the repo root:  python3 tools/build_pages.py
Edit the PAGES / AREAS data below, then re-run and commit the output.
"""
import json, html, datetime, pathlib

SITE = "https://decorique.club"
PHONE = "+91-86678-28159"
WA = "918667828159"
INSTAGRAM = "https://www.instagram.com/decorique_club/"
TODAY = datetime.date.today().isoformat()

# Areas of Chennai we take setups in. Keep this in step with the Google Business Profile service areas.
AREAS = [
    "Anna Nagar", "Ashok Nagar", "Adyar", "Alwarpet", "Ambattur", "Besant Nagar",
    "Chromepet", "ECR", "Egmore", "Guindy", "K.K. Nagar", "Kilpauk", "Kodambakkam",
    "Medavakkam", "Mogappair", "Mylapore", "Nungambakkam", "OMR", "Pallavaram",
    "Perungudi", "Porur", "Ramapuram", "Saidapet", "Sholinganallur", "T. Nagar",
    "Tambaram", "Thiruvanmiyur", "Vadapalani", "Valasaravakkam", "Velachery",
]

PAGES = [
    {
        "slug": "birthday-room-decoration-chennai",
        "nav": "Room decoration",
        "title": "Birthday Room Decoration in Chennai · Surprise Setups | Decorique",
        "desc": "Surprise birthday room decoration in Chennai: balloons, lights, banners and a photo corner, designed around one person and set up before they walk in. Quote in 24 hours.",
        "h1": "Birthday room decoration in Chennai",
        "lede": "A bedroom, a living room or a hotel room, turned into their favourite thing and ready before they open the door.",
        "hero": ("img/redroom.jpg", 1050, 1400, "Red and black birthday room with hanging balloons, candles and a bouquet on a gift box"),
        "service": "Birthday room decoration",
        "sections": [
            ("What a room setup includes", [
                "Every room is designed around the person, not picked from a catalogue. You tell us what they love, we send a mood image and a quote on WhatsApp within 24 hours, and we build it on the day.",
            ], [
                ("Decor Basic", "One themed wall or corner: balloons, props and lights, set up 2 to 3 hours before. Photos and a reel shared with you."),
                ("Decor Signature", "The full room, from backdrop to table: balloon garland, fairy lights, table styling and a corner made for photos."),
                ("Any theme", "Red and black, Spider-Man, a film premiere, a racing pit. A custom theme costs the same as one of ours."),
                ("Add a gift", "Polaroids, a chart board or a scrapbook placed in the room, so the reveal ends with something they keep."),
            ]),
            ("How the surprise works", [
                "You let us in while they are out, or we come early in the morning. Setup takes 2 to 3 hours. We leave the room ready, send you the photos, and you bring them in for the reveal.",
                "Hotel rooms and rented flats are fine. We use removable hooks and tape and take care not to mark the walls.",
            ], None),
        ],
        "gallery": [
            ("img/redblack.jpg", 619, 1100, "Red and black balloon wall with a Happy Birthday banner"),
            ("img/movie.jpg", 1100, 825, "TV room styled as a film premiere with film strips and balloons"),
            ("img/spider-room.jpg", 1050, 1400, "Spider-Man themed room with black, red and yellow balloons"),
            ("img/redroom-friends.jpg", 1050, 1400, "Two friends and a puppy in front of a red Happy Birthday wall"),
        ],
        "faq": [
            ("How much does birthday room decoration cost in Chennai?", "Every room is quoted, because size, theme and extras change the price. Tell us the plan and your budget on WhatsApp and we reply with a concept and a price within 24 hours. Nothing is charged until you confirm."),
            ("How far ahead should I book?", "At least 3 days for decor. Weekend dates go first, so book earlier for a Saturday or Sunday."),
            ("Can you decorate at midnight?", "Tell us the time you need it ready. Late-night and early-morning setups are possible on most dates; we confirm when we quote."),
        ],
    },
    {
        "slug": "terrace-birthday-decoration-chennai",
        "nav": "Terrace and rooftop",
        "title": "Terrace & Rooftop Birthday Decoration in Chennai | Decorique",
        "desc": "Terrace and rooftop birthday decoration in Chennai: fairy lights, balloons, rose petals and a table for the people they love. Designed around them, quoted in 24 hours.",
        "h1": "Terrace and rooftop birthday decoration in Chennai",
        "lede": "An empty terrace at sunset, then fairy lights, petals, a cake table and their favourite people waiting.",
        "hero": ("img/rooftop.jpg", 1050, 1400, "Rooftop with fairy lights, red and white balloons and rose petals"),
        "service": "Terrace and rooftop birthday decoration",
        "sections": [
            ("What we build on a terrace", [
                "Chennai terraces are made for evening surprises. We plan around the light, the wind and where the guests will stand, so it looks right in person and in the photos.",
            ], [
                ("Lights and canopy", "Fairy-light canopies, lanterns and candles, set up to glow the moment the sun goes down."),
                ("A table to sit at", "Cake table or a dinner table for two to twenty, with styling to match the theme."),
                ("Balloons and petals", "Balloon garlands weighted for the breeze, and a petal path to the reveal."),
                ("Fireworks finish", "Ask us about ending the night with sparklers or a small fireworks moment where it's allowed."),
            ]),
            ("Before you book", [
                "Check your building allows terrace events and tell us about stairs or a lift. We bring everything, set up in the late afternoon, and can take it all down after.",
            ], None),
        ],
        "gallery": [
            ("img/rooftop-cake.jpg", 1050, 1400, "Cake table on a rooftop under fairy lights"),
            ("img/rooftop-gifts.jpg", 1050, 1400, "Wrapped gifts and a chart board on a rug among rose petals"),
            ("img/squad.jpg", 1400, 1050, "Friends together under the fairy lights after a rooftop surprise"),
            ("img/fireworks.jpg", 1050, 1400, "Fireworks over a rooftop birthday"),
        ],
        "faq": [
            ("What if it rains?", "We watch the forecast with you. If rain is likely we either move the setup under cover or shift the date, and we agree the plan when you book."),
            ("How many guests can a terrace setup handle?", "Anything from a surprise for two to a party of twenty or more. The quote depends on the size of the table and seating."),
            ("Do you clean up afterwards?", "Yes, on the Full event package we take everything down. On other packages, ask and we add it to the quote."),
        ],
    },
    {
        "slug": "candlelight-tent-surprise-chennai",
        "nav": "Candlelight tent and beach",
        "title": "Candlelight Tent & Beach Birthday Surprise in Chennai | Decorique",
        "desc": "Candlelight tent and beach birthday surprises in Chennai: lanterns, fairy lights, a cake table and our handmade photo Ferris wheel. Designed around one person.",
        "h1": "Candlelight tent and beach birthday surprises in Chennai",
        "lede": "A tent of candles and fairy lights, indoors, on a terrace or by the sea, with a Ferris wheel made of their photos.",
        "hero": ("img/tentnight.jpg", 1100, 825, "Birthday girl smiling over her cake in a candlelit tent beside the photo Ferris wheel"),
        "service": "Candlelight tent and beach birthday surprise",
        "sections": [
            ("What goes into a tent setup", [
                "This is the setup people remember. It works for a couple, a best friend or a small group, and it can go almost anywhere you have the space and permission.",
            ], [
                ("The tent", "An indoor tent with gold fringe and balloons, or an open canopy outdoors, lit with candles, lanterns and fairy lights."),
                ("The photo Ferris wheel", "Our handmade wheel that turns their photos round and round. Made by us, one at a time."),
                ("Polaroid tree", "Their memories hanging from branches, each with a caption you choose."),
                ("Picnic table", "A low table with cushions, the cake and gifts laid out among candles."),
            ]),
            ("Beach setups", [
                "For a beach surprise along ECR, tell us the spot you have in mind. We help you pick a place where setups are allowed and plan around the tide and wind.",
            ], None),
        ],
        "gallery": [
            ("img/beach.jpg", 1100, 825, "Candlelit beach picnic table with lanterns at night"),
            ("img/tent-balloons.jpg", 1050, 1400, "Indoor tent with a Happy Birthday banner, gold fringe and balloons"),
            ("img/tent-gift.jpg", 787, 1400, "Birthday girl holding up a photo gift in a fairy-light tent"),
            ("img/beach-gifts.jpg", 1050, 1400, "Gifts laid out among candles: a scrapbook, a teddy and photo frames"),
        ],
        "faq": [
            ("Can you do a candlelight dinner setup for a couple?", "Yes. A tent or table for two with candles, lights and flowers is one of our most-asked setups. Tell us the date and place for a quote."),
            ("Can I add the photo Ferris wheel to any setup?", "Yes. It's in the booking form under Customised gifts, and we need a week to make it with your photos."),
            ("Is a beach setup allowed?", "Rules differ by beach and by private property. We only set up where it's allowed, and we help you find a spot."),
        ],
    },
    {
        "slug": "customised-gifts-chennai",
        "nav": "Customised gifts",
        "title": "Customised Birthday Gifts in Chennai · Handmade | Decorique",
        "desc": "Handmade customised birthday gifts in Chennai: polaroid sets, chart boards, scrapbooks, hand-painted T-shirts, hampers and themed bouquets. Made to order.",
        "h1": "Customised birthday gifts in Chennai",
        "lede": "Gifts we make by hand from your photos and stories, so nobody else could have given them.",
        "hero": ("img/hamper.jpg", 1400, 1050, "Gift hamper of teddies, letters, a scrapbook, a bouquet and small gifts"),
        "service": "Customised birthday gifts",
        "sections": [
            ("What we make", [
                "Every gift is made to order. You send the photos and the inside jokes, we design it, and you approve it before we finish.",
            ], [
                ("Polaroid set", "Polaroids made from your photos, each with a caption you pick."),
                ("Chart board", "Their story on one board, in the style of a \"Chapter 20\" birthday."),
                ("Scrapbook", "Page after page of photos, stickers and handwritten notes."),
                ("Hand-painted T-shirt", "A portrait or a design painted by hand on the back of a tee."),
                ("Gift hamper", "Teddies, letters, a scrapbook, a bouquet and small gifts in one box."),
                ("Themed bouquet", "Flowers wrapped in their colours, like lilies in black and gold."),
            ]),
            ("Ordering", [
                "Gifts take about a week. Custom gifts start with a 50% advance; the rest is due when it's handed over. Delivery is in Chennai for now, and we're working on shipping across India.",
            ], None),
        ],
        "gallery": [
            ("img/gift-polaroid.jpg", 952, 1188, "Polaroids tied with red bows, pegged along a birthday tent"),
            ("img/chart-long.jpg", 1050, 1400, "A long black chart board of photos, doodles and handwritten notes"),
            ("img/scrapbook.jpg", 1050, 1400, "Handmade scrapbook with stickers, photos and a teddy"),
            ("img/gift-tshirt.jpg", 517, 684, "White T-shirt with a Spider-Man portrait hand-painted on the back"),
            ("img/gift-box.jpg", 960, 1280, "Gift box with a watch, a framed photo and a handwritten letter"),
            ("img/bouquet-lilies.jpg", 960, 1280, "Handmade bouquet of purple and white lilies in black and gold wrap"),
        ],
        "faq": [
            ("How long does a customised gift take?", "About a week for most gifts. Ask on WhatsApp if your date is closer and we'll tell you what's possible."),
            ("Do you deliver outside Chennai?", "Not yet. Gifts will ship across India soon."),
            ("Can I add a gift to a decor booking?", "Yes. We place it in the setup so it's part of the reveal."),
        ],
    },
]

AREA_PAGE = {
    "slug": "areas-we-serve",
    "nav": "Areas we serve",
    "title": "Birthday Decoration Across Chennai · Areas We Serve | Decorique",
    "desc": "Decorique sets up birthday surprise decoration at homes, terraces, hotels and beaches across Chennai, from Anna Nagar and T. Nagar to OMR, ECR, Velachery and Tambaram.",
    "h1": "Birthday decoration across Chennai",
    "lede": "We come to you: your home, a terrace, a hotel room or the beach. Here's where we set up.",
    "hero": ("img/racing-group.jpg", 1050, 1400, "Friends posing in a racing-pit birthday setup under fairy lights"),
}

SERVICE_LINKS = [(p["slug"], p["nav"]) for p in PAGES] + [(AREA_PAGE["slug"], AREA_PAGE["nav"])]

e = html.escape


def wa_link(msg):
    from urllib.parse import quote
    return f"https://wa.me/{WA}?text={quote(msg)}"


def business_ref():
    return {"@id": SITE + "/#business"}


def head(p, ld):
    url = f"{SITE}/{p['slug']}/"
    img = f"{SITE}/{p['hero'][0]}"
    return f"""<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{e(p['title'])}</title>
<meta name="description" content="{e(p['desc'])}">
<meta name="theme-color" content="#4D1024">
<link rel="canonical" href="{url}">
<link rel="icon" type="image/svg+xml" href="/img/seal.svg">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Decorique">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="{e(p['h1'])} · Decorique">
<meta property="og:description" content="{e(p['desc'])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{img}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Young+Serif&family=Source+Serif+4:wght@400;600&display=swap">
<link rel="stylesheet" href="/css/page.css">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="brand" href="/"><img src="/img/seal.svg" alt="" width="36" height="36">Decorique</a>
  <a class="btn" href="/#book">Book a date</a>
</header>
<main id="main">
"""


def foot():
    links = "".join(f'<a href="/{s}/">{e(n)}</a>' for s, n in SERVICE_LINKS)
    return f"""</main>
<footer>
  <a href="/">Decorique home</a>{links}
  <a href="{wa_link('Hi Decorique! I have a question about a birthday setup.')}" rel="noopener">WhatsApp +91 86678 28159</a>
  <a href="{INSTAGRAM}" rel="noopener">Instagram</a>
  <span>Chennai, Tamil Nadu</span>
  <span>Open every day, 8 am to 11 pm</span>
</footer>
</body>
</html>
"""


def crumbs(p):
    return f'<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <span aria-current="page">{e(p["nav"])}</span></nav>\n'


def hero(p, msg):
    src, w, h, alt = p["hero"]
    return f"""<div class="hero">
  <div>
    <h1>{e(p['h1'])}</h1>
    <p class="lede">{e(p['lede'])}</p>
    <div class="acts">
      <a class="btn" href="{wa_link(msg)}" rel="noopener">Get a quote on WhatsApp</a>
      <a class="btn ghost" href="/#book">Plan it on the booking form</a>
    </div>
  </div>
  <figure><img src="/{src}" alt="{e(alt)}" width="{w}" height="{h}" fetchpriority="high"></figure>
</div>
"""


def cta(msg):
    return f"""<section class="cta">
  <h2>Tell us who it's for</h2>
  <p>Send the date, the area and what they love. You get a concept and a price on WhatsApp within 24 hours. Nothing is charged until you confirm.</p>
  <div class="acts"><a class="btn" href="{wa_link(msg)}" rel="noopener">Message us on WhatsApp</a><a class="btn ghost" href="/#book">Use the booking form</a></div>
</section>
"""


def breadcrumb_ld(p):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE + "/"},
        {"@type": "ListItem", "position": 2, "name": p["nav"], "item": f"{SITE}/{p['slug']}/"},
    ]}


def faq_ld(faq):
    return {"@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}


def build_service(p):
    url = f"{SITE}/{p['slug']}/"
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Service", "@id": url + "#service", "name": p["service"], "serviceType": p["service"],
         "description": p["desc"], "url": url, "image": f"{SITE}/{p['hero'][0]}",
         "provider": business_ref(),
         "areaServed": {"@type": "City", "name": "Chennai"}},
        breadcrumb_ld(p), faq_ld(p["faq"])]}
    msg = f"Hi Decorique! I'd like a quote for {p['service'].lower()}."
    out = [head(p, ld), crumbs(p), hero(p, msg)]
    for h2, paras, items in p["sections"]:
        out.append(f"<section>\n  <h2>{e(h2)}</h2>\n")
        out += [f"  <p>{e(t)}</p>\n" for t in paras]
        if items:
            out.append('  <ul class="list">' + "".join(f"<li><strong>{e(a)}</strong>{e(b)}</li>" for a, b in items) + "</ul>\n")
        out.append("</section>\n")
    out.append("<section>\n  <h2>Setups we've made</h2>\n  <div class=\"gallery\">")
    for src, w, h, alt in p["gallery"]:
        out.append(f'<figure><img src="/{src}" alt="{e(alt)}" width="{w}" height="{h}" loading="lazy"><figcaption>{e(alt)}</figcaption></figure>')
    out.append("</div>\n</section>\n")
    out.append("<section>\n  <h2>Questions people ask</h2>\n")
    out += [f"  <details><summary>{e(q)}</summary><p>{e(a)}</p></details>\n" for q, a in p["faq"]]
    out.append("</section>\n")
    out.append(f"<section>\n  <h2>Where we set up</h2>\n  <p>Anywhere in Chennai, including {e(', '.join(AREAS[:-1:3]))} and more. <a href=\"/areas-we-serve/\">See all the areas we serve</a>.</p>\n</section>\n")
    others = "".join(f'<li><a href="/{s}/">{e(n)}</a></li>' for s, n in SERVICE_LINKS if s != p["slug"])
    out.append(f'<section>\n  <h2>More from Decorique</h2>\n  <ul class="more">{others}</ul>\n</section>\n')
    out.append(cta(msg))
    out.append(foot())
    return "".join(out)


def build_areas():
    p = AREA_PAGE
    url = f"{SITE}/{p['slug']}/"
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebPage", "@id": url, "url": url, "name": p["title"], "about": business_ref()},
        breadcrumb_ld(p)]}
    msg = "Hi Decorique! I'd like to plan a birthday surprise in "
    out = [head(p, ld), crumbs(p), hero(p, msg)]
    out.append("<section>\n  <h2>Areas we cover</h2>\n  <p>We travel to you with everything we need. We cover every part of Chennai. These are some of the areas we set up in; if yours isn't listed, we still come to you.</p>\n")
    out.append('  <ul class="areas">' + "".join(f"<li>{e(a)}</li>" for a in AREAS) + "</ul>\n</section>\n")
    out.append("<section>\n  <h2>Where we set up</h2>\n  <ul class=\"list\">"
               "<li><strong>Homes and flats</strong>Bedrooms, living rooms and balconies, set up while they're out.</li>"
               "<li><strong>Terraces and rooftops</strong>Evening setups with lights, petals and a table for everyone.</li>"
               "<li><strong>Hotel rooms</strong>Room surprises for birthdays and anniversaries. Check the hotel allows decor and we plan around it.</li>"
               "<li><strong>Beaches along ECR</strong>Candlelight tents and picnic tables, where setups are allowed.</li>"
               "</ul>\n</section>\n")
    svc = "".join(f'<li><a href="/{s}/">{e(n)}</a></li>' for s, n in SERVICE_LINKS if s != p["slug"])
    out.append(f'<section>\n  <h2>What we do</h2>\n  <ul class="more">{svc}</ul>\n</section>\n')
    out.append(cta("Hi Decorique! I'd like to plan a birthday surprise. My area is "))
    out.append(foot())
    return "".join(out)


def build_sitemap():
    urls = [("/", "1.0")] + [(f"/{s}/", "0.8") for s, _ in SERVICE_LINKS]
    body = "".join(f"  <url><loc>{SITE}{u}</loc><lastmod>{TODAY}</lastmod><priority>{pr}</priority></url>\n" for u, pr in urls)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{body}</urlset>\n'


if __name__ == "__main__":
    root = pathlib.Path(__file__).resolve().parent.parent
    for p in PAGES:
        d = root / p["slug"]; d.mkdir(exist_ok=True)
        (d / "index.html").write_text(build_service(p))
    d = root / AREA_PAGE["slug"]; d.mkdir(exist_ok=True)
    (d / "index.html").write_text(build_areas())
    (root / "sitemap.xml").write_text(build_sitemap())
    print("built", len(PAGES) + 1, "pages and sitemap.xml")
