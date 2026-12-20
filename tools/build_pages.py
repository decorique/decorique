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
GUIDE_DATE = "2026-12-20"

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
        "nav": "Candlelight tent surprise",
        "title": "Candlelight Tent Birthday Surprise in Chennai · Fairy-Light Tents | Decorique",
        "desc": "Candlelight tent birthday surprises in Chennai: an indoor or terrace tent with lanterns, fairy lights, a cake table and our handmade photo Ferris wheel. Designed around one person.",
        "h1": "Candlelight tent birthday surprises in Chennai",
        "lede": "A tent of candles and fairy lights, indoors, on a terrace or by the sea, with a Ferris wheel made of their photos.",
        "hero": ("img/tentnight.jpg", 1100, 825, "Birthday girl smiling over her cake in a candlelit tent beside the photo Ferris wheel"),
        "service": "Candlelight tent birthday surprise",
        "sections": [
            ("What goes into a tent setup", [
                "This is the setup people remember. It works for a couple, a best friend or a small group, and it can go almost anywhere you have the space and permission.",
            ], [
                ("The tent", "An indoor tent with gold fringe and balloons, or an open canopy outdoors, lit with candles, lanterns and fairy lights."),
                ("The photo Ferris wheel", "Our handmade wheel that turns their photos round and round. Made by us, one at a time."),
                ("Polaroid tree", "Their memories hanging from branches, each with a caption you choose."),
                ("Picnic table", "A low table with cushions, the cake and gifts laid out among candles."),
            ]),
            ("Taking the tent outside", [
                "The tent works on a terrace or a lawn too. For a candle table by the sea, see our beach birthday surprise page; for a table for two, see candlelight dinners.",
            ], [
                ("Beach birthday surprise", "Candle tables and canopies along ECR, where setups are allowed.", "/beach-birthday-surprise-chennai/"),
                ("Candlelight dinner for two", "A table for two at home, on a terrace or by the beach.", "/candlelight-dinner-surprise-chennai/"),
            ]),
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
    {
        "slug": "beach-birthday-surprise-chennai",
        "nav": "Beach birthday surprise",
        "title": "Beach Birthday Surprise in Chennai · ECR Candle Setups | Decorique",
        "desc": "Beach birthday surprises in Chennai along ECR: a candlelit picnic table or tent by the sea, lanterns, cake and gifts, at a spot where setups are allowed. Quote in 24 hours.",
        "h1": "Beach birthday surprise in Chennai",
        "lede": "A low table by the sea, candles in the sand and the waves behind them. We find the spot, set it up and light it before you arrive.",
        "hero": ("img/beach.jpg", 1100, 825, "Candlelit beach picnic table with lanterns at night"),
        "service": "Beach birthday surprise",
        "sections": [
            ("Two ways to do it on the beach", [
                "Most beach surprises are for two: a couple, or a best friend. Some are for a small group. Both work best after sunset, when the candles carry the whole scene.",
            ], [
                ("Beach candle table", "A low picnic table with cushions, lanterns and tea lights, with the cake and gifts laid out among the candles. Made for two."),
                ("The candlelit tent", "An open tent or canopy, candles in the sand, fairy lights and a cake table, for a couple or a small group."),
                ("Add the photo Ferris wheel", "Our handmade wheel of their photos, turning beside the cake. It needs a week to make."),
                ("Add a handmade gift", "A scrapbook, a polaroid set or a letter in a box, placed in the setup so the night ends with something they keep."),
            ]),
            ("Where we set up", [
                "Crowded public beaches in the city aren't the place for a candlelit table. Most of our beach surprises happen along ECR, at beach houses, resorts or private stretches where the owner allows a setup.",
                "If you already have a place, tell us where it is. If you don't, tell us the area and the budget and we help you find a spot that allows it. We plan around the tide, the wind and the time of sunset, and we only set up where it's allowed.",
            ], None),
            ("What to plan on the day", [
                "We arrive about two hours before you, set up and light everything at the last moment, so the candles are fresh when you walk them down. Bring a shawl for the sea breeze and keep the reveal time fixed, because the light changes fast after sunset.",
            ], None),
        ],
        "gallery": [
            ("img/beach.jpg", 1100, 825, "Candlelit beach picnic table with lanterns at night"),
            ("img/beach-gifts.jpg", 1050, 1400, "Gifts laid out among candles: a scrapbook, a teddy and photo frames"),
            ("img/tentnight.jpg", 1100, 825, "Birthday girl smiling over her cake in a candlelit tent beside the photo Ferris wheel"),
            ("img/gift-polaroid.jpg", 952, 1188, "Polaroids tied with red bows, pegged along a birthday tent"),
        ],
        "faq": [
            ("Can you set up a birthday surprise on a beach in Chennai?", "Yes, along ECR at beach houses, resorts and private stretches where setups are allowed. We help you find a spot if you don't have one."),
            ("What time is best for a beach surprise?", "Just after sunset. We light the candles at the last moment so they're at their best when you arrive."),
            ("What happens if it's windy or it rains?", "We use lanterns and glass holders for the wind. If rain is likely we agree a backup date or a covered spot when you book."),
            ("How far ahead should I book a beach setup?", "At least 3 days, and a week if you want the photo Ferris wheel or a scrapbook added."),
        ],
    },
    {
        "slug": "candlelight-dinner-surprise-chennai",
        "nav": "Candlelight dinner for two",
        "title": "Candlelight Dinner Surprise for Couples in Chennai | Decorique",
        "desc": "Candlelight dinner setups for couples in Chennai: a table for two with candles, fairy lights, flowers and petals at home, on a terrace or by the beach. Birthdays, anniversaries, proposals.",
        "h1": "Candlelight dinner surprise for two in Chennai",
        "lede": "A table for two, candles and fairy lights, rose petals to the chair. You bring the food or order in; we make the place.",
        "hero": ("img/rooftop-cake.jpg", 1050, 1400, "Cake table on a rooftop under fairy lights"),
        "service": "Candlelight dinner setup for couples",
        "sections": [
            ("What we set up", [
                "A candlelight dinner is about the place more than the menu. We build the setting at your home, on your terrace or by the beach, so the evening feels like somewhere else.",
            ], [
                ("The table", "A dining table or a low picnic table for two, with a cloth, candles in holders and flowers in their colours."),
                ("The light", "Fairy-light canopy or wall, lanterns and tea lights, set to glow from the moment you walk in."),
                ("The path", "A rose-petal and candle path from the door to the table, for the reveal."),
                ("The extras", "A polaroid line of your photos, a letter in a box, a cake corner or a hand-painted gift."),
            ]),
            ("Birthdays, anniversaries and proposals", [
                "The same setup works for a birthday, an anniversary or a proposal. Tell us which it is and anything that matters to the two of you: a song, a date, a place you met. We build it into the decor.",
                "For proposals and milestone anniversaries, our Full event package plans the whole evening with you and takes everything down afterwards.",
            ], None),
            ("Food", [
                "We do the setting, not the cooking. Most couples order from a favourite restaurant or cook at home; we leave the table ready for it and can time the setup around a delivery.",
            ], None),
        ],
        "gallery": [
            ("img/rooftop.jpg", 1050, 1400, "Rooftop with fairy lights, red and white balloons and rose petals"),
            ("img/beach.jpg", 1100, 825, "Candlelit beach picnic table with lanterns at night"),
            ("img/cake-candles.jpg", 1050, 1400, "Birthday cake surrounded by lit candles"),
            ("img/redroom.jpg", 1050, 1400, "Red and black birthday room with hanging balloons, candles and a bouquet on a gift box"),
        ],
        "faq": [
            ("Where can you set up a candlelight dinner in Chennai?", "At your home, on a terrace or rooftop, in a hotel room that allows decor, or by the beach along ECR where setups are allowed."),
            ("Do you provide the food?", "No, we do the decor and setting. Order from your favourite place or cook at home and we leave the table ready for it."),
            ("Can you plan a proposal?", "Yes. Tell us the plan and we design the setup around the moment, including where to stand and when to light the candles."),
            ("How much does a candlelight dinner setup cost?", "It depends on the place, the size and the extras. Send us the details on WhatsApp and we reply with a concept and a quote within 24 hours."),
        ],
    },
    {
        "slug": "balloon-decoration-chennai",
        "nav": "Balloon decoration",
        "title": "Balloon Decoration for Birthdays in Chennai · At Home | Decorique",
        "desc": "Birthday balloon decoration in Chennai: balloon walls, garlands, ceiling balloons and themed colours, set up at your home, terrace or hotel room. Quote on WhatsApp in 24 hours.",
        "h1": "Balloon decoration for birthdays in Chennai",
        "lede": "Balloon walls, garlands and a ceiling full of balloons in their colours, set up while they're out.",
        "hero": ("img/redblack.jpg", 619, 1100, "Red and black balloon wall with a Happy Birthday banner"),
        "service": "Birthday balloon decoration",
        "sections": [
            ("What we do with balloons", [
                "Balloons are where most birthday decoration starts. We use them to build a backdrop that photographs well, not just a few bunches in the corner.",
            ], [
                ("Balloon wall", "A full wall or backdrop in two or three colours, with a Happy Birthday banner or their name."),
                ("Balloon garland", "An organic garland around a doorway, a mirror or the cake table."),
                ("Hanging and ceiling balloons", "Balloons hung at different heights across the room, or released from above for the reveal."),
                ("Themed colours", "Red and black, black and gold, pastel, or the colours of their team or favourite character."),
            ]),
            ("Balloons plus the rest", [
                "Balloons alone make a corner. Add fairy lights, a photo line and a cake table and you have a whole room. Our Decor Basic package covers one themed wall; Decor Signature covers the full room, terrace or tent.",
                "Outdoors on a terrace, we weight the garlands for the breeze and use colours that still read after sunset.",
            ], None),
        ],
        "gallery": [
            ("img/redroom.jpg", 1050, 1400, "Red and black room with hanging balloons, candles and a bouquet on a gift box"),
            ("img/spider-room.jpg", 1050, 1400, "Spider-Man themed room with black, red and yellow balloons"),
            ("img/vogue-cover.jpg", 1050, 1400, "Black and cream balloon wall with a magazine-cover easel"),
            ("img/tent-balloons.jpg", 1050, 1400, "Indoor tent with a Happy Birthday banner, gold fringe and balloons"),
        ],
        "faq": [
            ("Do you do only balloon decoration, without a full setup?", "Yes. Our Decor Basic package is one themed wall or corner, which can be mostly balloons with a banner and lights."),
            ("How long does balloon decoration take to set up?", "About 2 to 3 hours for a room. We come in while the birthday person is out."),
            ("Will the balloons mark the walls?", "We use removable hooks and tape and take care with painted walls, rented flats and hotel rooms."),
            ("How long do the balloons last?", "Air-filled balloons stay up for days. We use them for walls and garlands so the room still looks good the next morning."),
        ],
    },
    {
        "slug": "theme-birthday-decoration-chennai",
        "nav": "Theme decoration",
        "title": "Theme Birthday Decoration in Chennai · Any Theme | Decorique",
        "desc": "Theme birthday decoration in Chennai: Spider-Man rooms, racing pits, Vogue covers, movie premieres or any theme they love, built from scratch at your home or terrace.",
        "h1": "Theme birthday decoration in Chennai",
        "lede": "Pick the thing they love most. We turn it into a room: a racing pit, a magazine cover, a film premiere or a web of Spider-Man.",
        "hero": ("img/racing.jpg", 1050, 1400, "Red velvet curtains with fairy lights, a checkered banner and gifts beside a motorbike"),
        "service": "Theme birthday decoration",
        "sections": [
            ("Themes we've built in Chennai", [
                "Every one of these started with a WhatsApp message about what the person loves. None of them came from a catalogue.",
            ], [
                ("The racing pit", "Red velvet curtains, checkered flags with their bike or number, and a speed-limit sign with their age."),
                ("The Vogue wall", "A magazine cover made from their photo, their name in tall letters and a cover story on an easel."),
                ("The spider room", "Webs hung by hand across the room, black, red and yellow balloons and a surprise that drops from above."),
                ("Movie night premiere", "A living room turned into a premiere, ending on a birthday short film with its own credits."),
            ]),
            ("Your theme", [
                "A team, a show, a band, a game or an in-joke only your friends understand. Tell us about it and we design the decor around it. A custom theme costs the same as one of ours.",
                "We send a mood image with the quote, so you see the idea before you book.",
            ], None),
        ],
        "gallery": [
            ("img/vogue-wide.jpg", 1400, 1050, "Black and cream balloon wall with a Vogue-style magazine cover on an easel"),
            ("img/spider-room.jpg", 1050, 1400, "Spider-Man themed room with black, red and yellow balloons"),
            ("img/movie.jpg", 1100, 825, "TV room styled as a film premiere with film strips and balloons"),
            ("img/racing-group.jpg", 1050, 1400, "Friends posing in a racing-pit birthday setup under fairy lights"),
        ],
        "faq": [
            ("Can you do a theme that isn't on your site?", "Yes, almost any theme. Tell us what they love and we send a concept with the quote."),
            ("Does a custom theme cost more?", "No. A custom theme costs the same as one we've done before; the price depends on the size of the setup."),
            ("Can you add their photos to the theme?", "Yes. Photo lines, a magazine cover, a film poster or a chart board can all use your photos."),
        ],
    },
    {
        "slug": "anniversary-decoration-chennai",
        "nav": "Anniversary decoration",
        "title": "Anniversary Surprise Decoration in Chennai · Room & Terrace | Decorique",
        "desc": "Anniversary surprise decoration in Chennai: room, terrace and hotel-room setups with candles, petals, balloons and your photos, plus handmade gifts. Quote in 24 hours.",
        "h1": "Anniversary surprise decoration in Chennai",
        "lede": "Your photos on the wall, candles on the table and petals on the floor, ready before they walk in.",
        "hero": ("img/tent-gift.jpg", 787, 1400, "Holding up a photo gift in a fairy-light tent"),
        "service": "Anniversary surprise decoration",
        "sections": [
            ("Anniversary setups", [
                "The same craft we put into birthdays, built around the two of you: the years, the photos and the in-jokes.",
            ], [
                ("Room surprise", "Your bedroom or a hotel room in your colours, with balloons, candles, a banner and a gift table."),
                ("Terrace evening", "Fairy lights, a candle and petal path and a table for two, or for the family."),
                ("Photo story", "A polaroid line or a long chart board with photos from every year you've been together."),
                ("Candlelight dinner", "A table for two at home, on the terrace or by the beach. See our candlelight dinner setups."),
            ]),
            ("Hotel-room anniversaries", [
                "Many anniversary surprises happen in a hotel room. Check the hotel allows decor, tell us the room and check-in time, and we set up before you arrive.",
            ], None),
        ],
        "gallery": [
            ("img/redroom.jpg", 1050, 1400, "Red and black room with hanging balloons, candles and a bouquet on a gift box"),
            ("img/rooftop.jpg", 1050, 1400, "Rooftop with fairy lights, red and white balloons and rose petals"),
            ("img/chart-long.jpg", 1050, 1400, "A long black chart board of photos, doodles and handwritten notes"),
            ("img/bouquet-lilies.jpg", 960, 1280, "Handmade bouquet of purple and white lilies in black and gold wrap"),
        ],
        "faq": [
            ("Can you decorate a hotel room for our anniversary?", "Yes, if the hotel allows decor. Tell us the hotel and check-in time and we plan the setup around it."),
            ("Can you include our photos?", "Yes. Send them on WhatsApp and we print them as polaroids, a photo line or a chart board."),
            ("How far ahead should I book?", "At least 3 days for decor, and about a week if you want a scrapbook or hamper added."),
        ],
    },
]

GUIDES = [
    {
        "slug": "birthday-surprise-ideas-chennai",
        "nav": "Birthday surprise ideas in Chennai",
        "title": "15 Birthday Surprise Ideas in Chennai (Home, Terrace, Beach) | Decorique",
        "desc": "Birthday surprise ideas in Chennai that people actually remember: room reveals, terrace evenings, beach candle tables along ECR, themed rooms and handmade gifts, with tips for each.",
        "h1": "15 birthday surprise ideas in Chennai",
        "lede": "Ideas we've built or been asked for across Chennai, from a room reveal on a weekday morning to a candlelit table on the beach.",
        "hero": ("img/tentnight.jpg", 1100, 825, "Birthday girl smiling over her cake in a candlelit tent beside the photo Ferris wheel"),
        "sections": [
            ("At home", None, [
                ("1. The room reveal", "Decorate their bedroom while they're out, so the surprise is waiting when they open the door. Balloons in their colours, a banner and fairy lights are enough to change a room.", "/birthday-room-decoration-chennai/"),
                ("2. A midnight corner", "A small cake-table corner, ready for the stroke of twelve. Candles, ribbon bows and a mini line of their photos around the cake.", "/catalogue/#setups"),
                ("3. A themed room", "Turn the thing they love into the room itself: a racing pit for the bike fan, a Spider-Man web, a film premiere in the TV room.", "/theme-birthday-decoration-chennai/"),
                ("4. One gift at a time", "Build a fairy-light tent indoors and fill it with small gifts they open one by one, each with a note.", "/candlelight-tent-surprise-chennai/"),
                ("5. A birthday short film", "Collect videos from friends and family, cut them into a short film and play it on the TV with credits at the end.", None),
            ]),
            ("Outdoors", None, [
                ("6. A terrace evening", "Fairy lights, a petal path and a table for everyone, timed for sunset. Chennai terraces are made for this.", "/terrace-birthday-decoration-chennai/"),
                ("7. A beach candle table", "A low table by the sea along ECR with lanterns and the cake among the candles. Best just after sunset.", "/beach-birthday-surprise-chennai/"),
                ("8. A candlelight dinner for two", "For a partner: a table for two at home, on the roof or by the beach, with the food from their favourite place.", "/candlelight-dinner-surprise-chennai/"),
                ("9. Fireworks to finish", "End a terrace night with sparklers or a small fireworks moment, where your building allows it.", None),
            ]),
            ("Gifts that make the surprise", None, [
                ("10. A chart board of their year", "Photos, doodles and handwritten notes from friends on one long board, \"Chapter 20\" style.", "/customised-gifts-chennai/"),
                ("11. A scrapbook", "Page after page of memories. Start collecting photos at least a week before.", "/customised-gifts-chennai/"),
                ("12. A photo Ferris wheel", "A small handmade wheel that turns their photos round and round beside the cake.", "/candlelight-tent-surprise-chennai/"),
                ("13. A magazine cover", "Make them the cover star: a Vogue-style cover from their photo with a cover story about them.", "/theme-birthday-decoration-chennai/"),
                ("14. A hand-painted T-shirt", "A portrait of them, their pet or their favourite character painted on a tee.", "/customised-gifts-chennai/"),
                ("15. Letters from everyone", "Ask ten friends for a letter each and hand them over in a box, or hang them in the room.", None),
            ]),
            ("Making it work", [
                "Pick one idea and do it properly rather than five at once. Get someone to keep the birthday person out of the house for three hours. Decide the reveal time and stick to it, and have someone ready to film the moment they walk in.",
            ], None),
        ],
        "faq": [
            ("What's the best birthday surprise in Chennai on a small budget?", "A room or cake-table corner at home: balloons in their colours, a banner, candles and a line of their photos. It changes the room without needing a venue."),
            ("Where can I do a beach birthday surprise in Chennai?", "Along ECR at beach houses, resorts or private stretches that allow setups. Busy public city beaches aren't practical for a candlelit table."),
            ("How early should I plan a surprise?", "Three days is enough for decor. Give it a week if you want a handmade gift like a scrapbook, hamper or photo Ferris wheel."),
        ],
    },
    {
        "slug": "how-to-plan-a-surprise-birthday-party",
        "nav": "How to plan a surprise birthday",
        "title": "How to Plan a Surprise Birthday Party: A Step-by-Step Checklist | Decorique",
        "desc": "A simple checklist for planning a surprise birthday party in Chennai: picking the place, the guest list, keeping the secret, decoration, the reveal and what to do on the day.",
        "h1": "How to plan a surprise birthday party",
        "lede": "The checklist we use for the surprises we set up in Chennai, step by step, from a week before to the moment they walk in.",
        "hero": ("img/squad.jpg", 1400, 1050, "Friends together under the fairy lights after a rooftop surprise"),
        "sections": [
            ("A week before", [
                "Decide who it's for in one sentence: what do they love, and what would make them laugh or cry? Every other choice follows from that.",
            ], [
                ("Pick the place", "Their home, a friend's terrace, a hotel room or the beach. Check the building, hotel or owner allows decor.", None),
                ("Pick the time", "Morning reveals need a night-before setup or an early start. Evening reveals on a terrace or beach should be just after sunset.", None),
                ("Fix the guest list", "Small surprises go wrong less often. Make a group without the birthday person and agree one story to tell them.", None),
                ("Order the gifts", "Handmade gifts like a scrapbook or hamper take about a week. Polaroids and chart boards take 3 to 5 days.", "/customised-gifts-chennai/"),
            ]),
            ("Three days before", None, [
                ("Book the decor", "Send the date, area, place and theme. Ask for a mood image so you know what it will look like.", "/catalogue/"),
                ("Order the cake", "Match it to the theme and confirm the delivery time is before the reveal.", None),
                ("Plan the distraction", "Someone has to take them out for three hours. A haircut, a movie, a long lunch.", None),
            ]),
            ("On the day", None, [
                ("Let the decorators in", "Setup takes 2 to 3 hours. Keep the keys or the gate pass sorted the night before.", None),
                ("Hide the guests", "Everyone in place 15 minutes early, phones on silent, lights off if it's evening.", None),
                ("Light the candles last", "Candles and sparklers go on in the final minutes so they're at their best.", None),
                ("Film the reveal", "One person, one phone, recording from before the door opens. That video is the part they'll keep.", None),
            ]),
            ("Common mistakes", [
                "Telling too many people. Planning around a time they can easily change. Leaving the setup to the last hour. Forgetting a lighter. Choosing a public spot where decorations aren't allowed.",
            ], None),
        ],
        "faq": [
            ("How do I keep a surprise party secret?", "Keep the guest list small, make a group chat without them, and give everyone the same cover story. Tell guests the real time only on the day."),
            ("How long does birthday decoration take to set up?", "About 2 to 3 hours for a room or terrace. Plan the distraction for at least that long."),
            ("Can someone else set up the surprise for me in Chennai?", "Yes. We plan it with you on WhatsApp, set it up while they're out and send you photos when it's ready."),
        ],
    },
    {
        "slug": "handmade-birthday-gift-ideas",
        "nav": "Handmade birthday gift ideas",
        "title": "Handmade Birthday Gift Ideas They'll Keep · Personalised Gifts | Decorique",
        "desc": "Personalised handmade birthday gift ideas: polaroid sets, chart boards, scrapbooks, hand-painted T-shirts, hampers and photo gifts, with how long each takes to make in Chennai.",
        "h1": "Handmade birthday gift ideas they'll keep",
        "lede": "Gifts made from your photos and their story, so nobody else could have given them. What each one is and how long it takes.",
        "hero": ("img/hamper.jpg", 1400, 1050, "Gift hamper of teddies, letters, a scrapbook, a bouquet and small gifts"),
        "sections": [
            ("Photo gifts", None, [
                ("Polaroid set", "Your photos printed as polaroids, each with a caption, tied with bows. 3 to 5 days.", "/customised-gifts-chennai/"),
                ("Chart board", "Their year or their whole story on one long board: photos, doodles and notes from friends. 3 to 5 days.", "/customised-gifts-chennai/"),
                ("Scrapbook", "Page after page of photos, stickers and memories that pop up. About a week.", "/customised-gifts-chennai/"),
                ("Photo Ferris wheel", "A small handmade wheel that turns their photos. About a week.", "/candlelight-tent-surprise-chennai/"),
            ]),
            ("Made by hand", None, [
                ("Hand-painted T-shirt", "A portrait or design painted by hand on a tee. No prints, no stickers. 3 to 5 days.", "/customised-gifts-chennai/"),
                ("Themed bouquet", "Flowers wrapped in their colours, like lilies in black and gold.", "/customised-gifts-chennai/"),
                ("Gift box with a letter", "Their present, a framed photo and a handwritten letter in one box. 3 to 5 days.", "/customised-gifts-chennai/"),
                ("Gift hamper", "Teddies, letters, a scrapbook, a bouquet and their favourite things, packed as one. About a week.", "/customised-gifts-chennai/"),
            ]),
            ("Choosing the right one", [
                "For a best friend, a chart board or scrapbook full of shared memories. For a partner, a letter box or a polaroid set of your year together. For someone who has everything, a hand-painted T-shirt of something only they would recognise.",
                "Start collecting photos early. Ask friends for one photo and one line each, and you have most of a chart board or scrapbook already.",
            ], None),
        ],
        "faq": [
            ("How long does a handmade birthday gift take?", "3 to 5 days for polaroids, chart boards, T-shirts and gift boxes; about a week for a scrapbook, hamper or photo Ferris wheel."),
            ("Can a handmade gift be part of a decoration setup?", "Yes. We place it in the setup so the reveal ends with the gift."),
            ("Do you deliver handmade gifts across Chennai?", "Yes, anywhere in Chennai, or pick up, or placed inside a setup."),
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

SERVICE_LINKS = [("catalogue", "Catalogue of setups and gifts")] + [(p["slug"], p["nav"]) for p in PAGES] + [(AREA_PAGE["slug"], AREA_PAGE["nav"])]
GUIDE_LINKS = [("guides", "Guides")] + [("guides/" + g["slug"], g["nav"]) for g in GUIDES]
for g in GUIDES:
    g["path"] = "guides/" + g["slug"]
GUIDE_HUB = {
    "slug": "guides",
    "nav": "Guides",
    "title": "Birthday Surprise Guides and Ideas for Chennai | Decorique",
    "desc": "Free guides from Decorique: birthday surprise ideas in Chennai, how to plan a surprise birthday party step by step, and handmade birthday gift ideas.",
    "h1": "Birthday surprise guides",
    "lede": "What we've learned from setting up surprises across Chennai, written down so you can plan your own.",
    "hero": ("img/cake-candles.jpg", 1050, 1400, "Birthday cake with lit candles on a decorated table"),
}

e = html.escape


def wa_link(msg):
    from urllib.parse import quote
    return f"https://wa.me/{WA}?text={quote(msg)}"


def business_ref():
    return {"@id": SITE + "/#business"}


def head(p, ld):
    url = f"{SITE}/{p.get('path', p['slug'])}/"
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
<meta property="og:type" content="{p.get('ogtype', 'website')}">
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
    links = "".join(f'<a href="/{s}/">{e(n)}</a>' for s, n in SERVICE_LINKS + GUIDE_LINKS)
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


def section_body(paras, items):
    out = [f"  <p>{e(t)}</p>\n" for t in (paras or [])]
    if items:
        lis = []
        for it in items:
            a, b = it[0], it[1]
            link = it[2] if len(it) > 2 else None
            more = f' <a href="{e(link)}">See more</a>' if link else ""
            lis.append(f"<li><strong>{e(a)}</strong>{e(b)}{more}</li>")
        out.append('  <ul class="list">' + "".join(lis) + "</ul>\n")
    return out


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
        out += section_body(paras, items)
        out.append("</section>\n")
    out.append("<section>\n  <h2>Setups we've made</h2>\n  <div class=\"gallery\">")
    for src, w, h, alt in p["gallery"]:
        out.append(f'<figure><img src="/{src}" alt="{e(alt)}" width="{w}" height="{h}" loading="lazy"><figcaption>{e(alt)}</figcaption></figure>')
    out.append("</div>\n</section>\n")
    out.append("<section>\n  <h2>Questions people ask</h2>\n")
    out += [f"  <details><summary>{e(q)}</summary><p>{e(a)}</p></details>\n" for q, a in p["faq"]]
    out.append("</section>\n")
    out.append(f"<section>\n  <h2>Where we set up</h2>\n  <p>Anywhere in Chennai, including {e(', '.join(AREAS[:-1:3]))} and more. <a href=\"/areas-we-serve/\">See all the areas we serve</a>.</p>\n</section>\n")
    others = "".join(f'<li><a href="/{s}/">{e(n)}</a></li>' for s, n in SERVICE_LINKS + GUIDE_LINKS[1:] if s != p["slug"])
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


def guide_crumbs(p):
    if p is GUIDE_HUB:
        return crumbs(p)
    return f'<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/guides/">Guides</a> / <span aria-current="page">{e(p["nav"])}</span></nav>\n'


def guide_breadcrumb_ld(p):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE + "/"},
        {"@type": "ListItem", "position": 2, "name": "Guides", "item": SITE + "/guides/"},
        {"@type": "ListItem", "position": 3, "name": p["nav"], "item": f"{SITE}/{p['path']}/"},
    ]}


def build_guide(p):
    url = f"{SITE}/{p['path']}/"
    p["ogtype"] = "article"
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Article", "@id": url + "#article", "headline": p["h1"], "description": p["desc"],
         "image": f"{SITE}/{p['hero'][0]}", "url": url, "mainEntityOfPage": url,
         "datePublished": GUIDE_DATE, "dateModified": TODAY, "inLanguage": "en-IN",
         "author": {"@type": "Organization", "name": "Decorique", "url": SITE + "/"},
         "publisher": business_ref(), "about": {"@type": "Thing", "name": "Birthday surprise"}},
        guide_breadcrumb_ld(p), faq_ld(p["faq"])]}
    msg = "Hi Decorique! I read your guide and I'd like to plan a birthday surprise."
    out = [head(p, ld), guide_crumbs(p), hero(p, msg)]
    for h2, paras, items in p["sections"]:
        out.append(f"<section>\n  <h2>{e(h2)}</h2>\n")
        out += section_body(paras, items)
        out.append("</section>\n")
    out.append("<section>\n  <h2>Questions people ask</h2>\n")
    out += [f"  <details><summary>{e(q)}</summary><p>{e(a)}</p></details>\n" for q, a in p["faq"]]
    out.append("</section>\n")
    others = "".join(f'<li><a href="/{s}/">{e(n)}</a></li>' for s, n in GUIDE_LINKS[1:] + SERVICE_LINKS if s != p["path"])
    out.append(f'<section>\n  <h2>Read next</h2>\n  <ul class="more">{others}</ul>\n</section>\n')
    out.append(cta(msg))
    out.append(foot())
    return "".join(out)


def build_guide_hub():
    p = GUIDE_HUB
    url = f"{SITE}/guides/"
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "@id": url, "url": url, "name": p["title"], "description": p["desc"],
         "about": business_ref(),
         "hasPart": [{"@type": "Article", "headline": g["h1"], "url": f"{SITE}/{g['path']}/"} for g in GUIDES]},
        breadcrumb_ld(p)]}
    msg = "Hi Decorique! I'd like to plan a birthday surprise."
    out = [head(p, ld), crumbs(p), hero(p, msg)]
    out.append("<section>\n  <h2>Read the guides</h2>\n")
    out.append('  <ul class="list">' + "".join(
        f'<li><strong><a href="/{g["path"]}/">{e(g["h1"])}</a></strong>{e(g["desc"])}</li>' for g in GUIDES) + "</ul>\n</section>\n")
    svc = "".join(f'<li><a href="/{s}/">{e(n)}</a></li>' for s, n in SERVICE_LINKS)
    out.append(f'<section>\n  <h2>What we set up</h2>\n  <ul class="more">{svc}</ul>\n</section>\n')
    out.append(cta(msg))
    out.append(foot())
    return "".join(out)


def build_sitemap():
    urls = [("/", "1.0")] + [(f"/{s}/", "0.8") for s, _ in SERVICE_LINKS] + [(f"/{s}/", "0.6") for s, _ in GUIDE_LINKS]
    body = "".join(f"  <url><loc>{SITE}{u}</loc><lastmod>{TODAY}</lastmod><priority>{pr}</priority></url>\n" for u, pr in urls)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{body}</urlset>\n'


if __name__ == "__main__":
    root = pathlib.Path(__file__).resolve().parent.parent
    for p in PAGES:
        d = root / p["slug"]; d.mkdir(exist_ok=True)
        (d / "index.html").write_text(build_service(p))
    d = root / AREA_PAGE["slug"]; d.mkdir(exist_ok=True)
    (d / "index.html").write_text(build_areas())
    gd = root / "guides"; gd.mkdir(exist_ok=True)
    (gd / "index.html").write_text(build_guide_hub())
    for g in GUIDES:
        d = gd / g["slug"]; d.mkdir(exist_ok=True)
        (d / "index.html").write_text(build_guide(g))
    (root / "sitemap.xml").write_text(build_sitemap())
    print("built", len(PAGES) + 2 + len(GUIDES), "pages and sitemap.xml")
