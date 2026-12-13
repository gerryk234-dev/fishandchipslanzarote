// Editorial guides. Body HTML supports two build-time shortcodes:
//   [[tours:slug-a,slug-b]]  -> grid of tour cards from tours.json
//   [[prices]]               -> price table generated from tours.json
// Keep facts consistent with tours.json and site.json; prices are never typed by hand here.

export const UPDATED = "2026-10-22";

export const guides = [
  {
    slug: "best-excursions-in-lanzarote",
    pillar: true,
    en: {
      title: "Best Excursions in Lanzarote 2026: 12 Tours Ranked by a Local Agency",
      h1: "Best Excursions in Lanzarote 2026: 12 Tours Ranked by a Local Agency",
      meta: "The 12 best excursions in Lanzarote for 2026, ranked by the local agency that has sold them since 2000: boat trips, Timanfaya, La Graciosa, buggies and more, with prices.",
      lead: "We have been selling excursions in Lanzarote since 2000, from offices in Costa Teguise, Puerto del Carmen and Playa Blanca. This is the list we give guests who walk in and ask “what should we do?”",
      body: `
<h2>Our quick answer</h2>
<p>If you only book one excursion, book <strong>Lanzarote's Highlights Tour</strong>: the volcanoes and the north in one guided day. If you book two, add a boat day: <strong>La Graciosa</strong> for beaches, or <strong>Lobos Island</strong> for nature and dolphins. Couples on a short stay should not miss the <strong>sunset catamaran</strong>.</p>
<h2>1–3. The essential island days</h2>
<p>These three cover what makes Lanzarote unique: the volcanic landscape of Timanfaya, the lava caves of the north and the car-free island of La Graciosa.</p>
[[tours:lanzarotes-highlights-tour,la-graciosa-all-inclusive-catamaran-cruise,half-day-volcanoes-tour-2]]
<h2>4–6. Boat trips and wildlife</h2>
<p>Lanzarote's waters are home to dolphins all year. Sightings can never be guaranteed, but these trips give you the best chance, and the sunset ones are hard to beat for atmosphere.</p>
[[tours:lobos-island-dolphins-cruise,sunset-catamaran-dolphins,submarine-safari]]
<h2>7–9. Adrenaline</h2>
<p>Drive a buggy over volcanic tracks or take a jet ski out on the Atlantic. Book these early in summer: groups are small and fill up.</p>
[[tours:buggy-tour-maverick-can-am-trail,4-seater-buggy-tour-in-lanzarote,jet-ski-lanzarote-20-minute-express-jet-ski-rental]]
<h2>10–12. Something different</h2>
<p>A second island, a Sunday market or a cave tour for a windy day.</p>
[[tours:fuerteventura-delight,sunday-market-la-graciosa,caves-express]]
<h2>How we ranked them</h2>
<ul>
<li><strong>What guests tell us</strong> in our offices after the trip.</li>
<li><strong>Value for money</strong> compared with similar trips on the island.</li>
<li><strong>Reliability</strong>: how often a trip runs as planned, including in windy weather.</li>
</ul>
<h2>Keep planning your trip</h2>
<p>Go deeper by type with our guides to the [[link:guide:lanzarote-volcano-tours|volcano tours]], [[link:guide:best-catamaran-trips-lanzarote|catamaran trips]] and [[link:guide:best-beaches-lanzarote|best beaches]], see [[link:guide:things-to-do-lanzarote|things to do in Lanzarote]], or plan the week with the [[link:guide:lanzarote-7-day-itinerary|7-day itinerary]].</p>
<p>Not sure which suits you? Ask our assistant (bottom right), message us on WhatsApp or drop into one of our offices.</p>`,
      faqs: [
        ["What is the number one excursion in Lanzarote?", "Lanzarote's Highlights Tour, a full guided day (8 hours, €99) covering Timanfaya's volcanoes and the highlights of the north. It is the best overview for first-time visitors."],
        ["How many excursions should I book for a week in Lanzarote?", "Most guests book two or three: one island tour, one boat day and one activity such as a buggy or sunset cruise. Packs are cheaper if you book several."],
        ["Should I book excursions in advance?", "Yes for boat trips, buggies and jet skis in summer and school holidays, because places are limited. You can reserve with a small deposit and cancel free up to 24 hours before."]
      ]
    },
    es: {
      title: "Las mejores excursiones en Lanzarote 2026: 12 excursiones elegidas por una agencia local",
      h1: "Las mejores excursiones en Lanzarote 2026: 12 excursiones elegidas por una agencia local",
      meta: "Las 12 mejores excursiones en Lanzarote para 2026, elegidas por la agencia local que las vende desde 2000: barcos, Timanfaya, La Graciosa, buggies y más, con precios.",
      lead: "Vendemos excursiones en Lanzarote desde 2000, en oficinas de Costa Teguise, Puerto del Carmen y Playa Blanca. Esta es la lista que damos a quien entra y nos pregunta “¿qué hacemos?”",
      body: `
<h2>Respuesta rápida</h2>
<p>Si solo vas a reservar una excursión, que sea <strong>Lo Mejor de Lanzarote</strong>: los volcanes y el norte en un solo día con guía. Si reservas dos, añade un día en barco: <strong>La Graciosa</strong> para playas o la <strong>Isla de Lobos</strong> para naturaleza y delfines. Si vienes en pareja y pocos días, no te pierdas el <strong>catamarán al atardecer</strong>.</p>
<h2>1–3. Los días imprescindibles</h2>
<p>Estas tres cubren lo que hace única a Lanzarote: el paisaje volcánico de Timanfaya, las cuevas de lava del norte y La Graciosa, la isla sin coches.</p>
[[tours:lanzarotes-highlights-tour,la-graciosa-all-inclusive-catamaran-cruise,half-day-volcanoes-tour-2]]
<h2>4–6. Barcos y fauna marina</h2>
<p>En aguas de Lanzarote hay delfines todo el año. Nunca se pueden garantizar, pero estas salidas te dan la mejor oportunidad, y las del atardecer tienen un ambiente difícil de superar.</p>
[[tours:lobos-island-dolphins-cruise,sunset-catamaran-dolphins,submarine-safari]]
<h2>7–9. Adrenalina</h2>
<p>Conduce un buggy por pistas volcánicas o sal al Atlántico en moto de agua. En verano resérvalas con antelación: los grupos son pequeños y se llenan.</p>
[[tours:buggy-tour-maverick-can-am-trail,4-seater-buggy-tour-in-lanzarote,jet-ski-lanzarote-20-minute-express-jet-ski-rental]]
<h2>10–12. Algo diferente</h2>
<p>Otra isla, un mercadillo de domingo o unas cuevas para un día de viento.</p>
[[tours:fuerteventura-delight,sunday-market-la-graciosa,caves-express]]
<h2>Cómo las hemos elegido</h2>
<ul>
<li><strong>Lo que nos cuentan los clientes</strong> en nuestras oficinas al volver.</li>
<li><strong>Relación calidad-precio</strong> frente a excursiones similares en la isla.</li>
<li><strong>Fiabilidad</strong>: cuántas veces sale según lo previsto, también con viento.</li>
</ul>
<h2>Sigue planificando tu viaje</h2>
<p>Profundiza por tipo con nuestras guías de [[link:guide:lanzarote-volcano-tours|excursiones a los volcanes]], [[link:guide:best-catamaran-trips-lanzarote|catamaranes]] y [[link:guide:best-beaches-lanzarote|mejores playas]], mira [[link:guide:things-to-do-lanzarote|qué hacer en Lanzarote]] o planifica la semana con el [[link:guide:lanzarote-7-day-itinerary|itinerario de 7 días]].</p>
<p>¿No sabes cuál elegir? Pregunta a nuestro asistente (abajo a la derecha), escríbenos por WhatsApp o pasa por una de nuestras oficinas.</p>`,
      faqs: [
        ["¿Cuál es la excursión número uno en Lanzarote?", "Lo Mejor de Lanzarote, un día completo con guía (8 horas, 99 €) que recorre los volcanes de Timanfaya y lo mejor del norte. Es la mejor visión general para una primera visita."],
        ["¿Cuántas excursiones reservo para una semana?", "La mayoría reserva dos o tres: una excursión por la isla, un día en barco y una actividad como buggy o catamarán al atardecer. Los packs salen más baratos."],
        ["¿Conviene reservar con antelación?", "Sí para barcos, buggies y motos de agua en verano y vacaciones escolares, porque las plazas son limitadas. Puedes reservar con un pequeño depósito y cancelar gratis hasta 24 horas antes."]
      ]
    }
  },
  {
    slug: "lanzarote-excursion-prices",
    en: {
      title: "Lanzarote Excursion Prices 2026: What Every Tour Costs",
      h1: "Lanzarote Excursion Prices 2026: What Every Tour Costs",
      meta: "Every Lanzarote excursion price for 2026 in one table: boat trips from €51, volcano tours from €59, buggies from €170, packs from €79.90. Book direct with a small deposit.",
      lead: "One table with the current price of every excursion we sell, updated automatically from our booking catalogue. No hidden fees: you reserve online with a small deposit and pay the rest on the day.",
      body: `
<h2>All prices at a glance</h2>
[[prices]]
<h2>What affects the price?</h2>
<ul>
<li><strong>Duration</strong>: half-day tours (around 5 hours) cost less than full days (8–10 hours).</li>
<li><strong>Machine or boat</strong>: in buggies, the Can-Am Maverick Turbo X3 costs more than the Polaris or Can-Am Trail.</li>
<li><strong>Packs</strong>: booking several excursions together is cheaper than booking each one.</li>
</ul>
<h2>How payment works</h2>
<p>You reserve online with a <strong>small deposit</strong> and pay the balance on the day of the activity. Cancellation is <strong>free up to 24 hours</strong> before the activity. Prices shown are “from” prices; the final price for your date and group is confirmed before you pay.</p>`,
      faqs: [
        ["How much does a boat trip in Lanzarote cost?", "Short sunset and dolphin cruises start at €51. Full days to La Graciosa start at €64 and to Lobos Island at €72."],
        ["How much is a Timanfaya tour?", "The Half Day Volcanoes Tour is €59. Lanzarote's Highlights Tour, a full day covering Timanfaya and the north, is €99."],
        ["Do I pay everything online?", "No. You reserve with a small deposit and pay the balance on the day."]
      ]
    },
    es: {
      title: "Precios de excursiones en Lanzarote 2026: cuánto cuesta cada una",
      h1: "Precios de excursiones en Lanzarote 2026: cuánto cuesta cada una",
      meta: "Todos los precios de excursiones en Lanzarote 2026 en una tabla: barcos desde 51 €, volcanes desde 59 €, buggies desde 170 €, packs desde 79,90 €.",
      lead: "Una tabla con el precio actual de todas nuestras excursiones, actualizada automáticamente desde nuestro catálogo. Sin cargos ocultos: reservas online con un pequeño depósito y pagas el resto el día de la excursión.",
      body: `
<h2>Todos los precios</h2>
[[prices]]
<h2>¿De qué depende el precio?</h2>
<ul>
<li><strong>Duración</strong>: las de medio día (unas 5 horas) cuestan menos que las de día completo (8–10 horas).</li>
<li><strong>Vehículo o barco</strong>: en buggies, el Can-Am Maverick Turbo X3 cuesta más que el Polaris o el Can-Am Trail.</li>
<li><strong>Packs</strong>: reservar varias excursiones juntas sale más barato.</li>
</ul>
<h2>Cómo se paga</h2>
<p>Reservas online con un <strong>pequeño depósito</strong> y pagas el resto el día de la actividad. La cancelación es <strong>gratuita hasta 24 horas</strong> antes. Los precios son “desde”; el precio final para tu fecha y grupo se confirma antes de pagar.</p>`,
      faqs: [
        ["¿Cuánto cuesta una excursión en barco en Lanzarote?", "Los cruceros cortos al atardecer con delfines empiezan en 51 €. Los días completos a La Graciosa desde 64 € y a la Isla de Lobos desde 72 €."],
        ["¿Cuánto cuesta ir a Timanfaya?", "La excursión de medio día a los volcanes cuesta 59 €. Lo Mejor de Lanzarote, un día completo con Timanfaya y el norte, 99 €."],
        ["¿Pago todo online?", "No. Reservas con un pequeño depósito y pagas el resto el día de la excursión."]
      ]
    }
  },
  {
    slug: "lanzarote-shore-excursions-cruise-port",
    en: {
      title: "Lanzarote Shore Excursions from Arrecife Cruise Port (2026 Guide)",
      h1: "Lanzarote Shore Excursions from Arrecife Cruise Port (2026 Guide)",
      meta: "In Lanzarote on a cruise? Where ships dock in Arrecife, which excursions fit a port day, and how to book a shore excursion with a local agency instead of the ship.",
      lead: "Cruise ships call at Arrecife, Lanzarote's capital, usually for one day. Here is how to make the most of it, from a local agency that has been booking excursions on the island since 2000.",
      body: `
<h2>Where do cruise ships dock in Lanzarote?</h2>
<p>Large ships usually berth at the Muelle de los Mármoles, the commercial port a few kilometres north of Arrecife's centre; smaller ships can dock closer to town. Many cruise lines run a shuttle into the centre. Check your ship's daily programme for the exact berth.</p>
<h2>Which excursions fit a port day?</h2>
<p>Choose a tour that ends well before your ship's all-aboard time. Half-day tours of around five hours are the safest fit:</p>
[[tours:half-day-volcanoes-tour-2,caves-express,lanzarotes-highlights-tour]]
<p>Lanzarote's Highlights Tour is a full day (8 hours), so only choose it if your ship is in port long enough. Short activities such as the Submarine Safari or parascending are also an option if you'd rather stay near the coast.</p>
<h2>Booking a shore excursion with a local agency</h2>
<ul>
<li><strong>Tell us your ship and all-aboard time</strong> when you book, and we'll recommend tours that fit.</li>
<li>Ask us about <strong>pickup arrangements</strong> from the cruise terminal for your chosen tour.</li>
<li>You can talk to a real person <strong>24h on WhatsApp</strong> on the day.</li>
</ul>
<h2>Exploring Arrecife on your own</h2>
<p>If you prefer to stay in town, Arrecife's seafront, the Charco de San Ginés lagoon and the Castillo de San José are easy to explore on foot or by taxi.</p>`,
      faqs: [
        ["Can I see Timanfaya on a cruise stop in Lanzarote?", "Yes. The Half Day Volcanoes Tour (about 5 hours) is the most popular shore excursion. Tell us your all-aboard time so we can check it fits."],
        ["Is it cheaper to book shore excursions locally?", "Booking directly with a local agency is often cheaper than booking through the ship. Compare what is included before you decide."]
      ]
    },
    es: {
      title: "Excursiones en Lanzarote para cruceristas desde el puerto de Arrecife (2026)",
      h1: "Excursiones en Lanzarote para cruceristas desde el puerto de Arrecife (2026)",
      meta: "¿Llegas a Lanzarote en crucero? Dónde atracan los barcos en Arrecife, qué excursiones caben en una escala y cómo reservar con una agencia local.",
      lead: "Los cruceros hacen escala en Arrecife, la capital de Lanzarote, normalmente durante un día. Así puedes aprovecharlo, según una agencia local que organiza excursiones en la isla desde 2000.",
      body: `
<h2>¿Dónde atracan los cruceros en Lanzarote?</h2>
<p>Los barcos grandes suelen atracar en el Muelle de los Mármoles, el puerto comercial a pocos kilómetros al norte del centro de Arrecife; los más pequeños pueden atracar más cerca. Muchas navieras ofrecen lanzadera al centro. Consulta el programa diario de tu barco para el muelle exacto.</p>
<h2>¿Qué excursiones caben en una escala?</h2>
<p>Elige una excursión que termine con margen antes de la hora de embarque. Las de medio día, de unas cinco horas, son las más seguras:</p>
[[tours:half-day-volcanoes-tour-2,caves-express,lanzarotes-highlights-tour]]
<p>Lo Mejor de Lanzarote es un día completo (8 horas): elígela solo si tu barco está suficiente tiempo en puerto. También puedes optar por actividades cortas como el Submarine Safari o el parasailing.</p>
<h2>Reservar con una agencia local</h2>
<ul>
<li><strong>Dinos tu barco y la hora de embarque</strong> al reservar y te recomendamos excursiones que encajen.</li>
<li>Pregúntanos por la <strong>recogida</strong> en la terminal de cruceros para la excursión elegida.</li>
<li>Puedes hablar con una persona real <strong>24 h por WhatsApp</strong> ese mismo día.</li>
</ul>
<h2>Arrecife por tu cuenta</h2>
<p>Si prefieres quedarte en la ciudad, el paseo marítimo, el Charco de San Ginés y el Castillo de San José se visitan fácilmente a pie o en taxi.</p>`,
      faqs: [
        ["¿Puedo ver Timanfaya en una escala de crucero?", "Sí. La excursión de medio día a los volcanes (unas 5 horas) es la más popular entre cruceristas. Dinos tu hora de embarque para comprobar que encaja."],
        ["¿Es más barato reservar la excursión en tierra?", "Reservar directamente con una agencia local suele ser más barato que a través del barco. Compara qué incluye cada opción antes de decidir."]
      ]
    }
  },
  {
    slug: "windy-day-lanzarote-boat-cancelled",
    en: {
      title: "Windy Day in Lanzarote? What to Do When Your Boat Trip Is Cancelled",
      h1: "Windy Day in Lanzarote? What to Do When Your Boat Trip Is Cancelled",
      meta: "Lanzarote is windy, and boat trips are sometimes cancelled for safety. Here is what happens to your booking and the best excursions for a windy or rainy day.",
      lead: "Lanzarote's trade winds keep the island fresh, but some days the sea is too rough for boats to sail. Here is what happens to your booking, and what to do instead.",
      body: `
<h2>Why are boat trips cancelled?</h2>
<p>When wind and swell make a crossing unsafe or uncomfortable, the operator cancels or reschedules. This is a safety decision, made on the day. Trips to La Graciosa and Lobos, which cross open water, are the most affected.</p>
<h2>What happens to my booking?</h2>
<ul>
<li>If the operator cancels, we offer you another date or a different excursion.</li>
<li>If you want to cancel yourself, it is <strong>free up to 24 hours</strong> before the activity.</li>
<li>You can sort it out <strong>24h on WhatsApp</strong> or face to face in any of our offices.</li>
</ul>
<h2>Best excursions for a windy day</h2>
<p>These land-based tours run in most weather. The caves are almost entirely underground, so they are also our top pick for the rare rainy day.</p>
[[tours:caves-express,half-day-volcanoes-tour-2,lanzarotes-highlights-tour]]
<h2>Tips if you get seasick</h2>
<ul>
<li>Choose a short coastal trip (2 hours) rather than a long crossing.</li>
<li>Take seasickness tablets before boarding, not on the boat.</li>
<li>Sit in the middle of the boat and look at the horizon.</li>
</ul>`,
      faqs: [
        ["Do I get my money back if my boat trip is cancelled because of the weather?", "If the operator cancels, you can move to another date or excursion. Contact us on WhatsApp or at any office and we'll sort it out."],
        ["What can I do in Lanzarote on a rainy day?", "The volcanic caves of the north (Caves Express) are mostly underground and are the best rainy-day plan. Island coach tours also run in most weather."]
      ]
    },
    es: {
      title: "¿Día de viento en Lanzarote? Qué hacer si se cancela tu excursión en barco",
      h1: "¿Día de viento en Lanzarote? Qué hacer si se cancela tu excursión en barco",
      meta: "Lanzarote es ventosa y a veces se cancelan los barcos por seguridad. Qué pasa con tu reserva y las mejores excursiones para un día de viento o lluvia.",
      lead: "Los alisios mantienen fresca Lanzarote, pero algunos días el mar está demasiado agitado para navegar. Esto es lo que pasa con tu reserva y qué hacer en su lugar.",
      body: `
<h2>¿Por qué se cancelan las salidas en barco?</h2>
<p>Cuando el viento y el oleaje hacen que la travesía no sea segura o cómoda, la naviera cancela o cambia la salida. Es una decisión de seguridad que se toma el mismo día. Las excursiones a La Graciosa y Lobos, que cruzan mar abierto, son las más afectadas.</p>
<h2>¿Qué pasa con mi reserva?</h2>
<ul>
<li>Si la naviera cancela, te ofrecemos otra fecha u otra excursión.</li>
<li>Si quieres cancelar tú, es <strong>gratis hasta 24 horas</strong> antes de la actividad.</li>
<li>Lo resolvemos <strong>24 h por WhatsApp</strong> o en persona en cualquiera de nuestras oficinas.</li>
</ul>
<h2>Las mejores excursiones para un día de viento</h2>
<p>Estas excursiones por tierra salen con casi cualquier tiempo. Las cuevas son casi todo subterráneas, así que también son nuestra mejor opción para los pocos días de lluvia.</p>
[[tours:caves-express,half-day-volcanoes-tour-2,lanzarotes-highlights-tour]]
<h2>Consejos si te mareas</h2>
<ul>
<li>Elige una salida corta por la costa (2 horas) en lugar de una travesía larga.</li>
<li>Toma la pastilla para el mareo antes de embarcar, no en el barco.</li>
<li>Siéntate en el centro del barco y mira al horizonte.</li>
</ul>`,
      faqs: [
        ["¿Me devuelven el dinero si se cancela el barco por el tiempo?", "Si la naviera cancela, puedes cambiar a otra fecha u otra excursión. Escríbenos por WhatsApp o ven a cualquier oficina y lo solucionamos."],
        ["¿Qué hacer en Lanzarote un día de lluvia?", "Las cuevas volcánicas del norte (Caves Express) son casi todo subterráneas y son el mejor plan con lluvia. Las excursiones en autobús también salen con casi cualquier tiempo."]
      ]
    }
  },
  {
    slug: "lanzarote-excursions-with-kids",
    en: {
      title: "Lanzarote Excursions with Kids: 8 Family Favourites (2026)",
      h1: "Lanzarote Excursions with Kids: 8 Family Favourites (2026)",
      meta: "The best family excursions in Lanzarote: submarine safari, dolphin cruises, family buggies, La Graciosa and more. Tips on ages, timing and what to bring.",
      lead: "Families make up a big share of the guests in our offices. These are the excursions parents come back and thank us for.",
      body: `
<h2>Gentle and short: perfect for little ones</h2>
[[tours:submarine-safari,sunset-dolphins-cruise,parascending]]
<h2>Full family days</h2>
[[tours:la-graciosa-all-inclusive-catamaran-cruise,lobos-island-dolphins-cruise,lanzarotes-highlights-tour]]
<h2>For adventurous families</h2>
[[tours:family-buggy-tour-volcano-trek,watersports-fun-pack]]
<h2>Our tips for families</h2>
<ul>
<li><strong>Ask about age limits</strong> when booking: watersports and buggies have minimum ages.</li>
<li><strong>Go short first.</strong> Try a two-hour cruise before committing to a full day at sea.</li>
<li><strong>Sun protection all year</strong>: hats, sun cream and water, even in winter.</li>
<li><strong>Pack savings</strong>: if you plan several trips, ask about our packs.</li>
</ul>`,
      faqs: [
        ["What is the best excursion in Lanzarote for young children?", "The Submarine Safari: it lasts about an hour, no swimming is needed and kids love watching the fish through the windows."],
        ["Are there age limits on excursions?", "Some activities, such as jet skis, parascending and buggies, have minimum ages or heights. We confirm them when you book."]
      ]
    },
    es: {
      title: "Excursiones en Lanzarote con niños: 8 favoritas de las familias (2026)",
      h1: "Excursiones en Lanzarote con niños: 8 favoritas de las familias (2026)",
      meta: "Las mejores excursiones en familia en Lanzarote: submarino, cruceros con delfines, buggy familiar, La Graciosa y más. Consejos sobre edades y qué llevar.",
      lead: "Las familias son una gran parte de quienes pasan por nuestras oficinas. Estas son las excursiones por las que los padres vuelven a darnos las gracias.",
      body: `
<h2>Cortas y tranquilas: ideales para los más pequeños</h2>
[[tours:submarine-safari,sunset-dolphins-cruise,parascending]]
<h2>Días completos en familia</h2>
[[tours:la-graciosa-all-inclusive-catamaran-cruise,lobos-island-dolphins-cruise,lanzarotes-highlights-tour]]
<h2>Para familias aventureras</h2>
[[tours:family-buggy-tour-volcano-trek,watersports-fun-pack]]
<h2>Nuestros consejos</h2>
<ul>
<li><strong>Pregunta por la edad mínima</strong> al reservar: deportes acuáticos y buggies tienen límites.</li>
<li><strong>Empieza por algo corto.</strong> Prueba un crucero de dos horas antes de un día completo en el mar.</li>
<li><strong>Protección solar todo el año</strong>: gorra, crema y agua, también en invierno.</li>
<li><strong>Ahorra con packs</strong> si vas a hacer varias excursiones.</li>
</ul>`,
      faqs: [
        ["¿Cuál es la mejor excursión en Lanzarote para niños pequeños?", "El Submarine Safari: dura alrededor de una hora, no hace falta nadar y a los niños les encanta ver los peces por las ventanas."],
        ["¿Hay edad mínima en las excursiones?", "Algunas actividades, como motos de agua, parasailing y buggies, tienen edad o altura mínima. Te lo confirmamos al reservar."]
      ]
    }
  },
  {
    slug: "book-lanzarote-excursions-direct",
    en: {
      title: "Booking Lanzarote Excursions: Local Agency vs Big Booking Sites",
      h1: "Booking Lanzarote Excursions: Local Agency vs Big Booking Sites",
      meta: "Should you book Lanzarote excursions on a big booking site or with a local agency? What to check before you pay, and why local offices matter when plans change.",
      lead: "You can book Lanzarote excursions in many places: big international booking sites, your hotel desk, the ship or a local agency. Here is an honest comparison, and a checklist that works wherever you book.",
      body: `
<h2>What a local agency gives you</h2>
<ul>
<li><strong>Offices you can walk into</strong>: we have offices in Costa Teguise, Puerto del Carmen and Playa Blanca.</li>
<li><strong>Help when plans change</strong>: if the wind cancels a boat, we can move you to another date or tour in person or on WhatsApp.</li>
<li><strong>Local knowledge</strong>: which tour fits a cruise stop, a toddler or a windy week.</li>
<li><strong>Pay on the day</strong>: reserve with a small deposit and pay the balance on the day.</li>
</ul>
<h2>Checklist before you pay, wherever you book</h2>
<ol>
<li>Is there a real company with a physical address on the island?</li>
<li>Is the cancellation policy written clearly before you pay?</li>
<li>Are the pickup point and time confirmed in writing?</li>
<li>Can you reach a person on the day if something goes wrong?</li>
<li>Do the reviews mention the specific tour you are booking?</li>
</ol>
<h2>About Tickets Direct</h2>
<p>Tickets Direct has been selling excursions in Lanzarote since 2000 and grew out of Lineas Marítimas Romero, one of the island's best-known boat companies. We only work in Lanzarote, so every recommendation comes from people who live here.</p>`,
      faqs: [
        ["Is it safe to book Lanzarote excursions online?", "Yes, if the seller has a clear cancellation policy, a real address and a way to contact a person on the day. Tickets Direct has offices on the island and 24h WhatsApp support."],
        ["Is it cheaper to book directly with a local agency?", "Often, because there is no international platform taking a commission. Ask about our current offers and group discounts."]
      ]
    },
    es: {
      title: "Reservar excursiones en Lanzarote: agencia local o grandes webs de reservas",
      h1: "Reservar excursiones en Lanzarote: agencia local o grandes webs de reservas",
      meta: "¿Reservar excursiones en Lanzarote en una gran web o con una agencia local? Qué comprobar antes de pagar y por qué importan las oficinas locales cuando cambian los planes.",
      lead: "Puedes reservar excursiones en Lanzarote en muchos sitios: grandes webs internacionales, el hotel, el crucero o una agencia local. Esta es una comparación honesta y una lista de comprobación que sirve reserves donde reserves.",
      body: `
<h2>Qué te da una agencia local</h2>
<ul>
<li><strong>Oficinas a las que puedes ir</strong>: tenemos oficinas en Costa Teguise, Puerto del Carmen y Playa Blanca.</li>
<li><strong>Ayuda cuando cambian los planes</strong>: si el viento cancela un barco, te cambiamos de fecha o de excursión en persona o por WhatsApp.</li>
<li><strong>Conocimiento local</strong>: qué excursión encaja con una escala de crucero, un bebé o una semana de viento.</li>
<li><strong>Pago el día de la excursión</strong>: reservas con un pequeño depósito y pagas el resto ese día.</li>
</ul>
<h2>Antes de pagar, reserves donde reserves</h2>
<ol>
<li>¿Hay una empresa real con dirección física en la isla?</li>
<li>¿La política de cancelación está clara antes de pagar?</li>
<li>¿El punto y la hora de recogida están confirmados por escrito?</li>
<li>¿Puedes hablar con una persona ese día si algo falla?</li>
<li>¿Las opiniones hablan de la excursión concreta que reservas?</li>
</ol>
<h2>Sobre Tickets Direct</h2>
<p>Tickets Direct vende excursiones en Lanzarote desde 2000 y nació de Líneas Marítimas Romero, una de las navieras más conocidas de la isla. Solo trabajamos en Lanzarote, así que cada recomendación viene de gente que vive aquí.</p>`,
      faqs: [
        ["¿Es seguro reservar excursiones en Lanzarote online?", "Sí, si el vendedor tiene una política de cancelación clara, una dirección real y una forma de contactar con una persona ese día. Tickets Direct tiene oficinas en la isla y atención 24 h por WhatsApp."],
        ["¿Es más barato reservar directamente con una agencia local?", "Muchas veces sí, porque no hay una plataforma internacional cobrando comisión. Pregunta por nuestras ofertas actuales y descuentos para grupos."]
      ]
    }
  },
  {
    slug: "lanzarote-excursions-in-winter",
    en: {
      title: "Lanzarote in Winter: Which Excursions Run from November to March?",
      h1: "Lanzarote in Winter: Which Excursions Run from November to March?",
      meta: "Visiting Lanzarote in winter? Which excursions run, what the sea is like, sunset cruise times and the best tours for a winter holiday in the Canary Islands.",
      lead: "Winter is high season in Lanzarote: mild days, fewer crowds on the beaches and almost every excursion still running. Here is how to plan.",
      body: `
<h2>Do excursions run in winter?</h2>
<p>Yes. Island tours, caves, buggies and most boat trips run all year. The Atlantic can bring bigger swells in winter, so open-water crossings are more often affected by the weather. That is why we recommend booking boat days early in your holiday, so there is time to move them if needed.</p>
<h2>Best winter excursions</h2>
[[tours:lanzarotes-highlights-tour,caves-express,4-seater-buggy-tour-in-lanzarote]]
<h2>Sunset cruises in winter</h2>
<p>Days are shorter, so sunset cruises leave earlier in the evening. It is a great plan before dinner.</p>
[[tours:sunset-catamaran-dolphins,sunset-dolphins-cruise]]
<h2>What to bring</h2>
<ul>
<li>A light jacket for boats and evenings: it is breezy at sea.</li>
<li>Sun cream: the sun is strong all year.</li>
</ul>`,
      faqs: [
        ["Is Lanzarote warm enough for boat trips in winter?", "Daytime temperatures are mild in winter and boat trips run all year. Bring a light jacket for the breeze at sea."],
        ["What is the best excursion in Lanzarote in winter?", "Lanzarote's Highlights Tour is ideal in winter: comfortable temperatures for sightseeing and the volcanoes look spectacular in the clear light."]
      ]
    },
    es: {
      title: "Lanzarote en invierno: ¿qué excursiones salen de noviembre a marzo?",
      h1: "Lanzarote en invierno: ¿qué excursiones salen de noviembre a marzo?",
      meta: "¿Vas a Lanzarote en invierno? Qué excursiones salen, cómo está el mar, horarios de los cruceros al atardecer y las mejores excursiones para el invierno.",
      lead: "El invierno es temporada alta en Lanzarote: días suaves, menos gente en las playas y casi todas las excursiones en marcha. Así puedes planificarlo.",
      body: `
<h2>¿Salen las excursiones en invierno?</h2>
<p>Sí. Las excursiones por la isla, las cuevas, los buggies y la mayoría de los barcos salen todo el año. En invierno el Atlántico puede traer más oleaje, así que las travesías por mar abierto se ven afectadas con más frecuencia. Por eso recomendamos reservar los días de barco al principio de las vacaciones, para tener margen si hay que cambiarlos.</p>
<h2>Las mejores excursiones de invierno</h2>
[[tours:lanzarotes-highlights-tour,caves-express,4-seater-buggy-tour-in-lanzarote]]
<h2>Cruceros al atardecer en invierno</h2>
<p>Los días son más cortos, así que los cruceros al atardecer salen antes. Un plan perfecto antes de cenar.</p>
[[tours:sunset-catamaran-dolphins,sunset-dolphins-cruise]]
<h2>Qué llevar</h2>
<ul>
<li>Una chaqueta ligera para el barco y las noches: en el mar corre brisa.</li>
<li>Protector solar: el sol es fuerte todo el año.</li>
</ul>`,
      faqs: [
        ["¿Hace bastante calor en invierno para ir en barco?", "En invierno las temperaturas de día son suaves y los barcos salen todo el año. Lleva una chaqueta ligera para la brisa en el mar."],
        ["¿Cuál es la mejor excursión en Lanzarote en invierno?", "Lo Mejor de Lanzarote es ideal en invierno: temperaturas cómodas para hacer turismo y los volcanes lucen espectaculares con la luz clara."]
      ]
    }
  },

  {
    slug: "things-to-do-lanzarote",
    pillar: true,
    en: {
      title: "Things to Do in Lanzarote: The Complete Local Guide (2026)",
      h1: "Things to Do in Lanzarote: The Complete Guide",
      meta: "Everything worth doing in Lanzarote in 2026, by a local excursion agency: volcano tours, boat trips, beaches, buggies, water parks and family days — with real prices and how to book.",
      lead: "We live here and sell these experiences every day from offices in Costa Teguise, Puerto del Carmen and Playa Blanca. This is the honest local list of what is actually worth your time — and how to book it.",
      body: `
<h2>Start here: the whole island in one day</h2>
<p>If you do one thing, make it a guided island day. It joins up the volcanoes, the north and the famous César Manrique sites with a driver-guide who explains what you are looking at, so the rest of your holiday makes more sense.</p>
[[tours:lanzarotes-highlights-tour,lanzarote-grand-tour,half-day-volcanoes-tour-2]]
<h2>See the volcanoes: Timanfaya</h2>
<p>Timanfaya National Park is the reason most people come. You cannot drive through it yourself — access is by the park's own coach or on an organised tour — so a <a href="/trip-types/lanzarote-bus-tours/">bus tour</a> is the simplest way in, usually combined with the Jameos del Agua caves and a wine-country stop in La Geria.</p>
[[tours:full-day-volcanoes,caves-express,short-south-tour-volcano]]
<h2>Get on the water: boat trips & catamarans</h2>
<p>Lanzarote's clearest water is on its boat trips, and there are dolphins in these waters all year (never guaranteed, but common). See our <a href="/trip-types/lanzarote-boat-trips/">boat trips</a> or the dedicated [[link:guide:best-catamaran-trips-lanzarote|catamaran trips guide]] to choose.</p>
[[tours:la-graciosa-all-inclusive-catamaran-cruise,lobos-island-dolphins-cruise,sunset-catamaran-dolphins]]
<h2>Adventure: buggies, jet skis and diving</h2>
<p>Drive a <a href="/trip-types/buggies-lanzarote/">buggy</a> over volcanic tracks, open the throttle on a jet ski, or try a first dive. Groups are small, so book these a few days ahead in summer.</p>
[[tours:buggy-tour-maverick-can-am-trail,jet-ski-lanzarote-20-minute-express-jet-ski-rental,try-dive]]
<h2>Beaches and swimming</h2>
<p>From the golden sweep of Papagayo to surf-swept Famara, the beaches are a highlight in their own right. Full rundown in our [[link:guide:best-beaches-lanzarote|best beaches guide]]; the easiest way to reach the wild Papagayo coves is by catamaran from Playa Blanca.</p>
[[tours:papagayo-all-inclusive-catamaran-cruise,playa-blanca-to-papagayo-beach-catamaran-mini-cruise]]
<h2>Family days: water parks and animals</h2>
<p>Rainy or windy day, or just travelling with kids? The water parks and Rancho Texas are reliable winners. More ideas in our [[link:guide:lanzarote-excursions-with-kids|Lanzarote with kids guide]].</p>
[[tours:aquapark-costa-teguise,rancho-texas-animal-splash-park-entry,aqualava-playa-blanca]]
<h2>Plan by where you are staying</h2>
<p>Most excursions pick up from the three main resorts. Jump to your base: [[link:resort:costa-teguise|Costa Teguise]], [[link:resort:puerto-del-carmen|Puerto del Carmen]] or [[link:resort:playa-blanca|Playa Blanca]]. Arriving on a cruise? See [[link:guide:lanzarote-shore-excursions-cruise-port|shore excursions from Arrecife]].</p>
<h2>If the weather turns</h2>
<p>Lanzarote is windy by nature. If a boat day is cancelled, there is still plenty to do — see [[link:guide:windy-day-lanzarote-boat-cancelled|what to do on a windy day]] — and most land tours run right through [[link:guide:lanzarote-excursions-in-winter|winter]].</p>`,
      faqs: [
        ["What is the number one thing to do in Lanzarote?", "Visit Timanfaya National Park. Because you cannot drive through it yourself, the easiest way is a guided island tour that also covers the north and the César Manrique sites — the best single overview of the island."],
        ["Is one week enough to see Lanzarote?", "Yes. A week is plenty for the volcanoes, a boat day to La Graciosa or Lobos, a beach day at Papagayo and an adventure such as a buggy, with time left to relax. Three or four days covers the essentials."],
        ["What is there to do in Lanzarote with kids?", "Water parks (Aquapark Costa Teguise, Aqualava Playa Blanca), Rancho Texas animal park, gentle catamaran cruises and the submarine safari are the family favourites. See our Lanzarote with kids guide."],
        ["What can you do in Lanzarote for free?", "The beaches, the Sunday market in Teguise, walking the old town of Teguise and the Playa Blanca promenade cost nothing. Most paid attractions and all excursions can be booked with free cancellation up to 24 hours before."]
      ]
    },
    es: {
      title: "Qué hacer en Lanzarote: la guía local completa (2026)",
      h1: "Qué hacer en Lanzarote: la guía completa",
      meta: "Todo lo que merece la pena hacer en Lanzarote en 2026, por una agencia local: volcanes, barcos, playas, buggies, parques acuáticos y planes en familia, con precios reales y cómo reservar.",
      lead: "Vivimos aquí y vendemos estas experiencias cada día desde nuestras oficinas en Costa Teguise, Puerto del Carmen y Playa Blanca. Esta es la lista local y honesta de lo que de verdad merece la pena, y cómo reservarlo.",
      body: `
<h2>Empieza por aquí: toda la isla en un día</h2>
<p>Si solo haces una cosa, que sea un día de isla con guía. Une los volcanes, el norte y los famosos espacios de César Manrique con un guía-conductor que te explica lo que ves, y así el resto de tus vacaciones cobra sentido.</p>
[[tours:lanzarotes-highlights-tour,lanzarote-grand-tour,half-day-volcanoes-tour-2]]
<h2>Ver los volcanes: Timanfaya</h2>
<p>El Parque Nacional de Timanfaya es el motivo por el que vienen casi todos. No puedes recorrerlo con tu coche —se entra con la guagua del parque o en una excursión organizada—, así que una <a href="/es/trip-types/lanzarote-bus-tours-es/">excursión en autobús</a> es la forma más sencilla, normalmente junto a los Jameos del Agua y una parada en el viñedo de La Geria.</p>
[[tours:full-day-volcanoes,caves-express,short-south-tour-volcano]]
<h2>Al agua: barcos y catamaranes</h2>
<p>El agua más clara de Lanzarote está en sus barcos, y hay delfines todo el año (nunca garantizados, pero habituales). Mira nuestras <a href="/es/trip-types/excursiones-en-barco-por-lanzarote/">excursiones en barco</a> o la [[link:guide:best-catamaran-trips-lanzarote|guía de catamaranes]] para elegir.</p>
[[tours:la-graciosa-all-inclusive-catamaran-cruise,lobos-island-dolphins-cruise,sunset-catamaran-dolphins]]
<h2>Aventura: buggies, motos de agua y buceo</h2>
<p>Conduce un <a href="/es/trip-types/aventuras-y-safaris/">buggy</a> por pistas volcánicas, acelera en una moto de agua o prueba un primer bautismo de buceo. Los grupos son pequeños, así que resérvalas con unos días de antelación en verano.</p>
[[tours:buggy-tour-maverick-can-am-trail,jet-ski-lanzarote-20-minute-express-jet-ski-rental,try-dive]]
<h2>Playas y baño</h2>
<p>Desde el dorado de Papagayo hasta el oleaje de Famara, las playas son un plan en sí mismas. Todo el detalle en nuestra [[link:guide:best-beaches-lanzarote|guía de mejores playas]]; la forma más fácil de llegar a las calas de Papagayo es en catamarán desde Playa Blanca.</p>
[[tours:papagayo-all-inclusive-catamaran-cruise,playa-blanca-to-papagayo-beach-catamaran-mini-cruise]]
<h2>Días en familia: parques acuáticos y animales</h2>
<p>¿Día de viento o de lluvia, o viajas con niños? Los parques acuáticos y Rancho Texas no fallan. Más ideas en nuestra [[link:guide:lanzarote-excursions-with-kids|guía de Lanzarote con niños]].</p>
[[tours:aquapark-costa-teguise,rancho-texas-animal-splash-park-entry,aqualava-playa-blanca]]
<h2>Según dónde te alojes</h2>
<p>Casi todas las excursiones recogen en los tres grandes núcleos. Ve a tu base: [[link:resort:costa-teguise|Costa Teguise]], [[link:resort:puerto-del-carmen|Puerto del Carmen]] o [[link:resort:playa-blanca|Playa Blanca]]. ¿Llegas en crucero? Mira las [[link:guide:lanzarote-shore-excursions-cruise-port|excursiones desde el puerto de Arrecife]].</p>
<h2>Si cambia el tiempo</h2>
<p>Lanzarote es ventosa por naturaleza. Si se cancela un día de barco, hay mucho que hacer —mira [[link:guide:windy-day-lanzarote-boat-cancelled|qué hacer un día de viento]]— y casi todas las excursiones de tierra salen todo el [[link:guide:lanzarote-excursions-in-winter|invierno]].</p>`,
      faqs: [
        ["¿Qué es lo número uno que hacer en Lanzarote?", "Visitar el Parque Nacional de Timanfaya. Como no puedes recorrerlo con tu coche, lo más fácil es una excursión de isla con guía que incluya también el norte y los espacios de César Manrique: la mejor visión de conjunto de la isla."],
        ["¿Una semana es suficiente para ver Lanzarote?", "Sí. Una semana da de sobra para los volcanes, un día de barco a La Graciosa o Lobos, un día de playa en Papagayo y una actividad como un buggy, y aún queda tiempo para descansar. En tres o cuatro días ves lo esencial."],
        ["¿Qué hacer en Lanzarote con niños?", "Parques acuáticos (Aquapark Costa Teguise, Aqualava Playa Blanca), el parque de animales Rancho Texas, cruceros suaves en catamarán y el safari en submarino son los favoritos. Mira nuestra guía de Lanzarote con niños."],
        ["¿Qué se puede hacer gratis en Lanzarote?", "Las playas, el mercadillo del domingo en Teguise, pasear el casco antiguo de Teguise o el paseo de Playa Blanca no cuestan nada. Casi todas las atracciones y excursiones se reservan con cancelación gratuita hasta 24 horas antes."]
      ]
    }
  },

  {
    slug: "best-catamaran-trips-lanzarote",
    en: {
      title: "Best Catamaran Trips in Lanzarote 2026: La Graciosa, Papagayo & Sunset Cruises",
      h1: "Best Catamaran Trips in Lanzarote 2026",
      meta: "The best catamaran trips in Lanzarote for 2026, chosen by a local agency: La Graciosa and Papagayo cruises, sunset and dolphin sailings — with prices, what's included and which to pick.",
      lead: "A catamaran is the most comfortable way to see Lanzarote's coast: stable decks, shade, space to swim and usually food and drinks included. These are the ones we book most, and who each suits.",
      body: `
<h2>Our quick answer</h2>
<p>For a full beach day, take the <strong>La Graciosa</strong> or <strong>Papagayo all-inclusive catamaran</strong>. For couples and a short stay, the <strong>sunset catamaran</strong> is unbeatable. Want the best chance of dolphins? Choose a <strong>Lobos & dolphins</strong> sailing. All of these are part of our wider <a href="/trip-types/lanzarote-boat-trips/">boat trips</a> range.</p>
<h2>All-inclusive day cruises (La Graciosa & Papagayo)</h2>
<p>These are full days with lunch and drinks included, swim stops in sheltered bays and plenty of deck space. La Graciosa sails to the car-free island off the north coast; Papagayo cruises explore the golden coves of the south.</p>
[[tours:la-graciosa-all-inclusive-catamaran-cruise,papagayo-all-inclusive-catamaran-cruise,i-love-la-graciosa-catamaran-cruise]]
<h2>Sunset catamarans</h2>
<p>Two to three hours out of Puerto Calero or Playa Blanca as the light drops, usually with a drink and the chance of dolphins. The most romantic few hours on the island.</p>
[[tours:sunset-catamaran-dolphins,i-love-sunset-catamaran-cruise,sunset-dolphins-cruise]]
<h2>Dolphin and wildlife sailings</h2>
<p>Dolphins live in these waters year-round. Sightings are never guaranteed, but the Lobos and dolphin sailings give you the best odds, with time to swim off the boat.</p>
[[tours:lobos-island-dolphins-cruise,lanzarote-dolphins-whales-watching]]
<h2>Which catamaran is right for you?</h2>
<ul>
<li><strong>Families:</strong> an all-inclusive La Graciosa or Papagayo day — food sorted, shallow swim stops, room for kids to move.</li>
<li><strong>Couples:</strong> the sunset catamaran.</li>
<li><strong>Short stay, one boat trip only:</strong> Papagayo from Playa Blanca, or La Graciosa if you are in the north.</li>
<li><strong>Keen on wildlife:</strong> a Lobos & dolphins sailing.</li>
</ul>
<h2>What's included and what to bring</h2>
<p>Most all-inclusive cruises include lunch, soft drinks and often a local wine or beer, plus snorkelling gear. Bring a towel, sun cream, a light layer for the breeze and a waterproof phone case. Pickup from the main resorts can usually be added when you book — the exact point and time are on your e-ticket.</p>
<p>Not sure which to choose? Ask our assistant (bottom right), message us on WhatsApp, or see the full [[link:guide:things-to-do-lanzarote|things to do in Lanzarote]] guide.</p>`,
      faqs: [
        ["Which is the best catamaran trip in Lanzarote?", "For most people the all-inclusive La Graciosa or Papagayo day cruise — a full day with lunch, drinks and swim stops. Couples usually prefer the shorter sunset catamaran."],
        ["Are catamaran trips good for families?", "Yes. Catamarans are stable and roomy, the all-inclusive cruises sort out lunch, and swim stops are in sheltered bays. They are among the easiest boat trips with children."],
        ["Will I see dolphins on a catamaran cruise?", "Often, but never guaranteed — dolphins are wild. The Lobos and dolphin-watching sailings are designed around the best sighting areas and give you the best chance."],
        ["Do catamaran trips include food and drinks?", "The all-inclusive day cruises do — usually lunch, soft drinks and a local wine or beer. Shorter sunset trips typically include one drink. Each tour page lists exactly what is included."]
      ]
    },
    es: {
      title: "Mejores excursiones en catamarán en Lanzarote 2026: La Graciosa, Papagayo y atardecer",
      h1: "Mejores excursiones en catamarán en Lanzarote 2026",
      meta: "Las mejores excursiones en catamarán en Lanzarote para 2026, elegidas por una agencia local: La Graciosa y Papagayo, atardecer y delfines, con precios, qué incluyen y cuál elegir.",
      lead: "El catamarán es la forma más cómoda de ver la costa de Lanzarote: cubiertas estables, sombra, espacio para bañarse y normalmente comida y bebida incluidas. Estas son las que más reservamos y a quién le va cada una.",
      body: `
<h2>Respuesta rápida</h2>
<p>Para un día de playa completo, el <strong>catamarán todo incluido de La Graciosa</strong> o de <strong>Papagayo</strong>. En pareja y pocos días, el <strong>catamarán al atardecer</strong> no tiene rival. ¿Quieres la mejor oportunidad de ver delfines? Elige una salida de <strong>Lobos y delfines</strong>. Todas forman parte de nuestras <a href="/es/trip-types/excursiones-en-barco-por-lanzarote/">excursiones en barco</a>.</p>
<h2>Cruceros de día todo incluido (La Graciosa y Papagayo)</h2>
<p>Días completos con comida y bebida incluidas, paradas de baño en bahías resguardadas y mucha cubierta. La Graciosa navega a la isla sin coches del norte; los de Papagayo recorren las calas doradas del sur.</p>
[[tours:la-graciosa-all-inclusive-catamaran-cruise,papagayo-all-inclusive-catamaran-cruise,i-love-la-graciosa-catamaran-cruise]]
<h2>Catamaranes al atardecer</h2>
<p>Dos o tres horas desde Puerto Calero o Playa Blanca mientras cae la luz, normalmente con una copa y la posibilidad de ver delfines. Las horas más románticas de la isla.</p>
[[tours:sunset-catamaran-dolphins,i-love-sunset-catamaran-cruise,sunset-dolphins-cruise]]
<h2>Salidas de delfines y fauna</h2>
<p>Hay delfines todo el año en estas aguas. Nunca se garantizan, pero las salidas a Lobos y de delfines te dan la mejor oportunidad, con tiempo para bañarte desde el barco.</p>
[[tours:lobos-island-dolphins-cruise,lanzarote-dolphins-whales-watching]]
<h2>¿Cuál es tu catamarán?</h2>
<ul>
<li><strong>Familias:</strong> un día todo incluido de La Graciosa o Papagayo: comida resuelta, baños en aguas tranquilas y sitio para los niños.</li>
<li><strong>Parejas:</strong> el catamarán al atardecer.</li>
<li><strong>Pocos días, un solo barco:</strong> Papagayo desde Playa Blanca, o La Graciosa si estás en el norte.</li>
<li><strong>Amantes de la fauna:</strong> una salida de Lobos y delfines.</li>
</ul>
<h2>Qué incluye y qué llevar</h2>
<p>La mayoría de cruceros todo incluido llevan comida, refrescos y a menudo vino o cerveza local, además de equipo de snorkel. Lleva toalla, protector solar, una capa ligera para la brisa y una funda estanca para el móvil. La recogida en los principales núcleos suele poder añadirse al reservar; el punto y la hora exactos van en tu e-ticket.</p>
<p>¿No sabes cuál elegir? Pregunta a nuestro asistente (abajo a la derecha), escríbenos por WhatsApp o mira la guía completa de [[link:guide:things-to-do-lanzarote|qué hacer en Lanzarote]].</p>`,
      faqs: [
        ["¿Cuál es la mejor excursión en catamarán en Lanzarote?", "Para la mayoría, el crucero de día todo incluido de La Graciosa o Papagayo: un día completo con comida, bebida y paradas de baño. En pareja suele preferirse el catamarán al atardecer, más corto."],
        ["¿Los catamaranes son buenos para familias?", "Sí. Son estables y amplios, los todo incluido resuelven la comida y los baños son en bahías tranquilas. Están entre los barcos más fáciles con niños."],
        ["¿Veré delfines en el catamarán?", "A menudo, pero nunca está garantizado: son salvajes. Las salidas de Lobos y de avistamiento de delfines se diseñan sobre las mejores zonas y dan la mayor probabilidad."],
        ["¿Los catamaranes incluyen comida y bebida?", "Los cruceros de día todo incluido sí: normalmente comida, refrescos y vino o cerveza local. Los de atardecer, más cortos, suelen incluir una copa. Cada ficha indica exactamente qué incluye."]
      ]
    }
  },

  {
    slug: "best-beaches-lanzarote",
    en: {
      title: "Best Beaches in Lanzarote 2026: Papagayo, Famara & Where to Swim",
      h1: "Best Beaches in Lanzarote: Where to Swim, Surf & Relax",
      meta: "A local guide to the best beaches in Lanzarote for 2026: Papagayo, Famara, Costa Teguise and Playa Blanca — swimming, wind, facilities, and the easiest ways to reach them.",
      lead: "Lanzarote has beaches for every mood — sheltered family bays, golden protected coves and wild surf strands. Here is where to go, what each is like, and how to reach the ones you cannot drive to.",
      body: `
<h2>Papagayo — the island's famous coves</h2>
<p>A string of golden, protected coves at the southern tip, inside the Los Ajaches natural monument. Calm, clear water and no development — but little shade and a bumpy dirt road in. The relaxed way to visit is by boat from Playa Blanca, dropping you right on the water.</p>
[[tours:papagayo-all-inclusive-catamaran-cruise,playa-blanca-to-papagayo-beach-catamaran-mini-cruise]]
<h2>Famara — the surf beach</h2>
<p>A dramatic six-kilometre strand under cliffs in the north-west. Spectacular for a walk and the home of Lanzarote surfing, but strong currents and wind mean it is for surfing and paddling, not relaxed swimming. Great to pair with a north island tour.</p>
<h2>Playa de las Cucharas — Costa Teguise</h2>
<p>The main resort beach of <a href="/excursions-from/costa-teguise/">Costa Teguise</a>: wide, sandy, with sunbeds, cafés and steady wind that makes it a windsurf hub. Easy and family-friendly.</p>
<h2>Playa Chica & Playa Grande — Puerto del Carmen</h2>
<p>Sheltered, central and walkable from the hotels of <a href="/excursions-from/puerto-del-carmen/">Puerto del Carmen</a>. Playa Chica is a small, calm cove that is also the island's most popular shore-diving spot.</p>
<h2>Playa Blanca — Dorada, Flamingo & the promenade</h2>
<p>Calm, shallow, man-made bays that are ideal for young families, linked by a long seafront promenade. <a href="/excursions-from/playa-blanca/">Playa Blanca</a> is also the launch point for Papagayo boat trips and the Fuerteventura ferry.</p>
<h2>Natural vs resort beaches — how to choose</h2>
<ul>
<li><strong>Want facilities and easy access:</strong> Cucharas, Playa Grande, or the Playa Blanca bays.</li>
<li><strong>Want wild and scenic:</strong> Papagayo (go by boat) and Famara (for the view and surf).</li>
<li><strong>Travelling with small children:</strong> the sheltered Playa Blanca bays and Playa Chica.</li>
<li><strong>Windy day:</strong> the south coast is usually the most sheltered.</li>
</ul>
<h2>Make a beach day of it</h2>
<p>Reach Papagayo by catamaran, add snorkelling or try a water sport off the sand. See more [[link:guide:things-to-do-lanzarote|things to do in Lanzarote]] or go straight to <a href="/trip-types/water-sports-activities/">water sports</a>.</p>
[[tours:jet-ski-lanzarote-20-minute-express-jet-ski-rental,parascending]]`,
      faqs: [
        ["What is the best beach in Lanzarote?", "For calm, scenic swimming, the Papagayo coves near Playa Blanca are the island's finest — easiest to reach by boat. For facilities and easy access, Playa de las Cucharas in Costa Teguise or Playa Grande in Puerto del Carmen."],
        ["Can you swim at Famara beach?", "Famara is beautiful but has strong currents and wind, so it is better for surfing, bodyboarding and walking than for relaxed swimming. For easy swimming choose the resort beaches or Papagayo."],
        ["How do you get to Papagayo beach?", "By the dirt road from Playa Blanca (a small charge, rough surface, limited shade) or — more relaxed — by catamaran or boat trip from Playa Blanca marina that anchors off the coves."],
        ["Which Lanzarote beaches are best for families?", "The sheltered, shallow bays of Playa Blanca (Dorada and Flamingo) and Playa Chica in Puerto del Carmen are calm and easy with young children."]
      ]
    },
    es: {
      title: "Mejores playas de Lanzarote 2026: Papagayo, Famara y dónde bañarse",
      h1: "Mejores playas de Lanzarote: dónde bañarte, surfear y relajarte",
      meta: "Guía local de las mejores playas de Lanzarote para 2026: Papagayo, Famara, Costa Teguise y Playa Blanca — baño, viento, servicios y la forma más fácil de llegar.",
      lead: "Lanzarote tiene playa para cada momento: calas familiares resguardadas, arenales dorados protegidos y playas de surf salvajes. Aquí tienes dónde ir, cómo es cada una y cómo llegar a las que no se accede en coche.",
      body: `
<h2>Papagayo — las calas famosas de la isla</h2>
<p>Una sucesión de calas doradas y protegidas en la punta sur, dentro del monumento natural de Los Ajaches. Agua tranquila y cristalina y nada de construcción, pero poca sombra y una pista de tierra para llegar. La forma cómoda de visitarlas es en barco desde Playa Blanca, que te deja a pie de agua.</p>
[[tours:papagayo-all-inclusive-catamaran-cruise,playa-blanca-to-papagayo-beach-catamaran-mini-cruise]]
<h2>Famara — la playa del surf</h2>
<p>Un arenal espectacular de seis kilómetros bajo el risco, en el noroeste. Impresionante para pasear y cuna del surf en Lanzarote, pero con corrientes y viento fuertes: es para surfear y mojar los pies, no para un baño tranquilo. Ideal junto a una excursión por el norte.</p>
<h2>Playa de las Cucharas — Costa Teguise</h2>
<p>La playa principal de <a href="/es/excursiones-desde/costa-teguise/">Costa Teguise</a>: amplia, de arena, con hamacas, cafeterías y un viento constante que la hace un punto de windsurf. Cómoda y familiar.</p>
<h2>Playa Chica y Playa Grande — Puerto del Carmen</h2>
<p>Resguardadas, céntricas y a pie desde los hoteles de <a href="/es/excursiones-desde/puerto-del-carmen/">Puerto del Carmen</a>. Playa Chica es una cala pequeña y tranquila, además del punto de buceo desde costa más popular de la isla.</p>
<h2>Playa Blanca — Dorada, Flamingo y el paseo</h2>
<p>Bahías tranquilas y poco profundas, perfectas para familias con niños y unidas por un largo paseo marítimo. <a href="/es/excursiones-desde/playa-blanca/">Playa Blanca</a> es también el punto de salida de los barcos a Papagayo y del ferry a Fuerteventura.</p>
<h2>Playas naturales o de resort: cómo elegir</h2>
<ul>
<li><strong>Quieres servicios y acceso fácil:</strong> Cucharas, Playa Grande o las bahías de Playa Blanca.</li>
<li><strong>Quieres algo salvaje y con paisaje:</strong> Papagayo (ve en barco) y Famara (por las vistas y el surf).</li>
<li><strong>Viajas con niños pequeños:</strong> las bahías resguardadas de Playa Blanca y Playa Chica.</li>
<li><strong>Día de viento:</strong> la costa sur suele ser la más resguardada.</li>
</ul>
<h2>Haz un día de playa completo</h2>
<p>Llega a Papagayo en catamarán, añade snorkel o prueba un deporte acuático sobre la arena. Mira más [[link:guide:things-to-do-lanzarote|cosas que hacer en Lanzarote]] o ve directo a <a href="/es/trip-types/deportes-y-actividades-acuaticas/">deportes acuáticos</a>.</p>
[[tours:jet-ski-lanzarote-20-minute-express-jet-ski-rental,parascending]]`,
      faqs: [
        ["¿Cuál es la mejor playa de Lanzarote?", "Para baño tranquilo y con paisaje, las calas de Papagayo junto a Playa Blanca son las mejores de la isla, y lo más fácil es llegar en barco. Para servicios y acceso cómodo, Playa de las Cucharas en Costa Teguise o Playa Grande en Puerto del Carmen."],
        ["¿Se puede uno bañar en Famara?", "Famara es preciosa pero tiene corrientes y viento fuertes, así que es mejor para surf, bodyboard y pasear que para un baño tranquilo. Para bañarte con comodidad, elige las playas de resort o Papagayo."],
        ["¿Cómo se llega a la playa de Papagayo?", "Por la pista de tierra desde Playa Blanca (con un pequeño pago, firme irregular y poca sombra) o, más cómodo, en catamarán o barco desde el puerto de Playa Blanca, que fondea frente a las calas."],
        ["¿Qué playas de Lanzarote son mejores para familias?", "Las bahías resguardadas y poco profundas de Playa Blanca (Dorada y Flamingo) y Playa Chica en Puerto del Carmen son tranquilas y cómodas con niños pequeños."]
      ]
    }
  },

  {
    slug: "lanzarote-7-day-itinerary",
    en: {
      title: "7 Days in Lanzarote: The Perfect Itinerary (2026)",
      h1: "7 Days in Lanzarote: The Perfect Itinerary",
      meta: "A local 7-day Lanzarote itinerary for 2026: volcanoes, a boat day, beaches, adventure and the north — day by day, with the excursions to book and how to pace it.",
      lead: "Seven days is the sweet spot for Lanzarote: enough for the volcanoes, a boat day, the beaches and an adventure, with time left to do nothing. Here is how we would spread it out, with the excursions worth booking for each day.",
      body: `
<h2>Day 1 — Settle in and find your feet</h2>
<p>Arrival day. Check in, walk your resort's seafront and get your bearings. If you already know the week is busy, this is the evening to book your boat day and island tour before they fill up. See where you are based: [[link:resort:costa-teguise|Costa Teguise]], [[link:resort:puerto-del-carmen|Puerto del Carmen]] or [[link:resort:playa-blanca|Playa Blanca]].</p>
<h2>Day 2 — The volcanoes and the island tour</h2>
<p>Do the big sightseeing day early so the rest of the island makes sense. A guided island tour covers Timanfaya, the north and the César Manrique sites in one go.</p>
[[tours:lanzarotes-highlights-tour,half-day-volcanoes-tour-2,lanzarote-grand-tour]]
<h2>Day 3 — Beach and recover</h2>
<p>After a long tour day, slow down. Head to Papagayo or your nearest resort beach — full rundown in our [[link:guide:best-beaches-lanzarote|best beaches guide]].</p>
<h2>Day 4 — A day on the water</h2>
<p>Your boat day: La Graciosa for beaches, Lobos for wildlife, or a Papagayo catamaran. Pick with our [[link:guide:best-catamaran-trips-lanzarote|catamaran trips guide]].</p>
[[tours:la-graciosa-all-inclusive-catamaran-cruise,lobos-island-dolphins-cruise,papagayo-all-inclusive-catamaran-cruise]]
<h2>Day 5 — Adventure</h2>
<p>Add some adrenaline: a buggy over volcanic tracks, a jet ski, or a first dive. Small groups, so book ahead.</p>
[[tours:buggy-tour-maverick-can-am-trail,jet-ski-lanzarote-20-minute-express-jet-ski-rental,try-dive]]
<h2>Day 6 — A second island or the caves</h2>
<p>Take the ferry day-trip to Fuerteventura's dunes, or visit the lava caves — a good option if the wind is up.</p>
[[tours:fuerteventura-delight,caves-express,submarine-safari]]
<h2>Day 7 — Flex and sunset</h2>
<p>Keep the last day loose for whatever you loved most, a market, or shopping — then finish with a sunset catamaran.</p>
[[tours:sunset-catamaran-dolphins,sunday-market-la-graciosa]]
<h2>How to pace a week here</h2>
<ul>
<li>Book the island tour and the boat day for <strong>early in the week</strong>, so there is room to move them if the weather turns.</li>
<li>Don't stack two big excursions back to back — leave a beach or pool day between them.</li>
<li>Everything can be reserved with a deposit and <strong>free cancellation up to 24 hours before</strong>, so you can lock in the popular days without committing your whole week.</li>
</ul>
<p>Shorter stay? The first four days above are the essentials. More ideas in [[link:guide:things-to-do-lanzarote|things to do in Lanzarote]].</p>`,
      faqs: [
        ["Is 7 days enough for Lanzarote?", "Yes — a week is ideal. It covers the volcanoes, a boat day, the beaches and an adventure with time to relax. You can even fit a day trip to Fuerteventura or La Graciosa."],
        ["How many excursions should I book for a week?", "Most guests book two or three: one island tour, one boat day and one activity such as a buggy or sunset cruise. Booking several together is usually cheaper with a pack."],
        ["What is the best day to do the island tour?", "Early in your stay. It gives you an overview that makes the rest of the week make sense, and leaves spare days later in case you want to repeat something or the weather moves a boat trip."]
      ]
    },
    es: {
      title: "7 días en Lanzarote: el itinerario perfecto (2026)",
      h1: "7 días en Lanzarote: el itinerario perfecto",
      meta: "Itinerario local de 7 días por Lanzarote para 2026: volcanes, día de barco, playas, aventura y el norte, día a día, con las excursiones que reservar y cómo organizarlo.",
      lead: "Una semana es la medida perfecta para Lanzarote: da para los volcanes, un día de barco, las playas y una aventura, y aún queda tiempo para no hacer nada. Así la repartiríamos nosotros, con las excursiones que merece la pena reservar cada día.",
      body: `
<h2>Día 1 — Llegar y ubicarse</h2>
<p>Día de llegada. Entra al hotel, pasea el frente marítimo de tu zona y ubícate. Si ya sabes que la semana viene cargada, esta es la noche para reservar el día de barco y la excursión de isla antes de que se llenen. Mira dónde te alojas: [[link:resort:costa-teguise|Costa Teguise]], [[link:resort:puerto-del-carmen|Puerto del Carmen]] o [[link:resort:playa-blanca|Playa Blanca]].</p>
<h2>Día 2 — Los volcanes y la excursión de isla</h2>
<p>Haz pronto el gran día de turismo para que el resto de la isla cobre sentido. Una excursión con guía cubre Timanfaya, el norte y los espacios de César Manrique de una vez.</p>
[[tours:lanzarotes-highlights-tour,half-day-volcanoes-tour-2,lanzarote-grand-tour]]
<h2>Día 3 — Playa y recuperar</h2>
<p>Tras un día largo de tour, baja el ritmo. Vete a Papagayo o a la playa más cercana de tu zona: todo el detalle en nuestra [[link:guide:best-beaches-lanzarote|guía de playas]].</p>
<h2>Día 4 — Un día en el agua</h2>
<p>Tu día de barco: La Graciosa por las playas, Lobos por la fauna o un catamarán a Papagayo. Elige con nuestra [[link:guide:best-catamaran-trips-lanzarote|guía de catamaranes]].</p>
[[tours:la-graciosa-all-inclusive-catamaran-cruise,lobos-island-dolphins-cruise,papagayo-all-inclusive-catamaran-cruise]]
<h2>Día 5 — Aventura</h2>
<p>Añade adrenalina: un buggy por pistas volcánicas, una moto de agua o un primer bautismo de buceo. Grupos pequeños, así que resérvalo con antelación.</p>
[[tours:buggy-tour-maverick-can-am-trail,jet-ski-lanzarote-20-minute-express-jet-ski-rental,try-dive]]
<h2>Día 6 — Otra isla o las cuevas</h2>
<p>Haz la excursión en ferry a las dunas de Fuerteventura, o visita las cuevas de lava, buena opción si sopla viento.</p>
[[tours:fuerteventura-delight,caves-express,submarine-safari]]
<h2>Día 7 — Libre y atardecer</h2>
<p>Deja el último día suelto para lo que más te haya gustado, un mercadillo o compras, y termina con un catamarán al atardecer.</p>
[[tours:sunset-catamaran-dolphins,sunday-market-la-graciosa]]
<h2>Cómo organizar una semana aquí</h2>
<ul>
<li>Reserva la excursión de isla y el día de barco para el <strong>principio de la semana</strong>, para tener margen si cambia el tiempo.</li>
<li>No encadenes dos excursiones grandes seguidas: deja un día de playa o piscina entre ellas.</li>
<li>Todo se reserva con depósito y <strong>cancelación gratuita hasta 24 horas antes</strong>, así aseguras los días populares sin comprometer toda la semana.</li>
</ul>
<p>¿Estancia más corta? Los primeros cuatro días de arriba son lo esencial. Más ideas en [[link:guide:things-to-do-lanzarote|qué hacer en Lanzarote]].</p>`,
      faqs: [
        ["¿Siete días son suficientes para Lanzarote?", "Sí, una semana es ideal. Cubre los volcanes, un día de barco, las playas y una aventura con tiempo para descansar. Incluso cabe una excursión a Fuerteventura o La Graciosa."],
        ["¿Cuántas excursiones reservo para una semana?", "La mayoría reserva dos o tres: una de isla, un día de barco y una actividad como un buggy o un catamarán al atardecer. Reservar varias juntas suele salir más barato con un pack."],
        ["¿Cuál es el mejor día para la excursión de isla?", "Al principio de la estancia. Te da una visión de conjunto que hace que el resto de la semana tenga sentido, y deja días libres por si quieres repetir algo o el tiempo mueve un día de barco."]
      ]
    }
  },

  {
    slug: "lanzarote-without-a-car",
    en: {
      title: "Exploring Lanzarote Without a Car (2026): Buses, Taxis & Excursions",
      h1: "Exploring Lanzarote Without a Car",
      meta: "How to get around Lanzarote without a car in 2026: the bus network, taxis and the excursions that reach the sights you can't easily get to on your own.",
      lead: "You do not need a hire car to see the best of Lanzarote. Between the resort buses, taxis and organised excursions with hotel pickup, most visitors manage the whole island car-free — and some of the best sights are easier that way.",
      body: `
<h2>The short answer</h2>
<p>Stay in a resort, use the local bus and taxis for beaches and towns, and book <strong>excursions with hotel pickup</strong> for everything further out. Timanfaya in particular you cannot drive through yourself, so a tour is the natural choice.</p>
[[tours:lanzarotes-highlights-tour,half-day-volcanoes-tour-2,lanzarote-grand-tour]]
<h2>The bus network</h2>
<p>Lanzarote's public buses (guaguas) link the main resorts and Arrecife reliably and cheaply. They are great for hopping between Puerto del Carmen, Playa Honda, Arrecife and the airport, less so for remote sights, which run infrequently. Have small change or a travel card.</p>
<h2>Taxis</h2>
<p>Taxis are metered, widely available at resort ranks and reasonable for short hops to a beach, a restaurant or a marina. For a full day of sightseeing they add up fast, which is where an excursion with included transport wins.</p>
<h2>Excursions with hotel pickup — the car-free advantage</h2>
<p>This is the key: our island tours, caves trips and most boat days include pickup from the main resorts, so the sights that are awkward to reach independently become the easy part of your trip. The exact point and time are on your e-ticket.</p>
[[tours:caves-express,buggy-tour-maverick-can-am-trail,la-graciosa-all-inclusive-catamaran-cruise]]
<h2>Getting to the other islands</h2>
<p>No car needed at all: ferries and catamarans leave from Playa Blanca and the marinas for La Graciosa, Lobos and Fuerteventura.</p>
[[tours:fuerteventura-express-transfer-ferry,la-graciosa-express-transfer-ferry,lobos-island-express-transfers-ferry]]
<h2>What is hard to reach without a car (so book a tour)</h2>
<ul>
<li><strong>Timanfaya National Park</strong> — you cannot drive the volcano route yourself; go on a tour.</li>
<li><strong>The north</strong> (Mirador del Río, Jameos del Agua, Cueva de los Verdes) — scattered and poorly served by bus.</li>
<li><strong>Papagayo beaches</strong> — a rough dirt road; easiest by boat from Playa Blanca.</li>
<li><strong>La Geria wine country</strong> — best as part of an island tour.</li>
</ul>
<p>Based in a resort? See what reaches you from [[link:resort:costa-teguise|Costa Teguise]], [[link:resort:puerto-del-carmen|Puerto del Carmen]] and [[link:resort:playa-blanca|Playa Blanca]], or browse [[link:tours|all excursions with pickup]].</p>`,
      faqs: [
        ["Can you get around Lanzarote without a car?", "Yes. The resort buses and taxis cover towns and beaches, and organised excursions with hotel pickup reach the sights that are awkward to get to independently, such as Timanfaya and the north. Many visitors never hire a car."],
        ["Do excursions include hotel pickup?", "Most island tours, cave trips and boat days include pickup from the main resorts. The exact pickup point and time are confirmed on your e-ticket after you book."],
        ["How do I visit Timanfaya without a car?", "You cannot drive the volcano route yourself even with a car — access is on the park coach or an organised tour. A guided island tour with pickup is the simplest way to visit, and usually includes the north and a La Geria stop too."],
        ["Are buses or excursions better in Lanzarote?", "Buses are great value for beaches and towns near your resort. For the volcanoes, the north and the other islands, excursions with included transport save time and reach places buses do not serve well."]
      ]
    },
    es: {
      title: "Lanzarote sin coche (2026): guaguas, taxis y excursiones",
      h1: "Descubrir Lanzarote sin coche",
      meta: "Cómo moverse por Lanzarote sin coche en 2026: la red de guaguas, los taxis y las excursiones con recogida que llegan a los lugares difíciles de alcanzar por tu cuenta.",
      lead: "No necesitas coche de alquiler para ver lo mejor de Lanzarote. Entre las guaguas de los núcleos, los taxis y las excursiones con recogida en el hotel, la mayoría se mueve por toda la isla sin coche, y algunos de los mejores sitios son más fáciles así.",
      body: `
<h2>Respuesta rápida</h2>
<p>Alójate en un núcleo turístico, usa la guagua y los taxis para playas y pueblos, y reserva <strong>excursiones con recogida en el hotel</strong> para todo lo que quede lejos. Timanfaya, en concreto, no se puede recorrer con tu coche, así que la excursión es la opción natural.</p>
[[tours:lanzarotes-highlights-tour,half-day-volcanoes-tour-2,lanzarote-grand-tour]]
<h2>La red de guaguas</h2>
<p>Las guaguas de Lanzarote conectan los principales núcleos con Arrecife de forma fiable y barata. Van muy bien para moverse entre Puerto del Carmen, Playa Honda, Arrecife y el aeropuerto, y peor para sitios remotos, con menos frecuencia. Lleva cambio o una tarjeta de transporte.</p>
<h2>Taxis</h2>
<p>Los taxis van con taxímetro, hay paradas en los núcleos y salen a cuenta para trayectos cortos a una playa, un restaurante o un puerto. Para un día entero de turismo se encarecen rápido, y ahí gana una excursión con transporte incluido.</p>
<h2>Excursiones con recogida: la ventaja sin coche</h2>
<p>Esta es la clave: nuestras excursiones de isla, las de cuevas y casi todos los días de barco incluyen recogida en los principales núcleos, así que los sitios incómodos de alcanzar por tu cuenta se vuelven la parte fácil del viaje. El punto y la hora exactos van en tu e-ticket.</p>
[[tours:caves-express,buggy-tour-maverick-can-am-trail,la-graciosa-all-inclusive-catamaran-cruise]]
<h2>Llegar a las otras islas</h2>
<p>Sin coche: los ferris y catamaranes salen de Playa Blanca y los puertos hacia La Graciosa, Lobos y Fuerteventura.</p>
[[tours:fuerteventura-express-transfer-ferry,la-graciosa-express-transfer-ferry,lobos-island-express-transfers-ferry]]
<h2>Lo difícil de alcanzar sin coche (reserva excursión)</h2>
<ul>
<li><strong>Parque Nacional de Timanfaya</strong> — no puedes conducir la ruta de los volcanes; ve en excursión.</li>
<li><strong>El norte</strong> (Mirador del Río, Jameos del Agua, Cueva de los Verdes) — disperso y mal comunicado en guagua.</li>
<li><strong>Las playas de Papagayo</strong> — pista de tierra; lo más fácil es en barco desde Playa Blanca.</li>
<li><strong>La Geria</strong> — mejor como parte de una excursión de isla.</li>
</ul>
<p>¿Te alojas en un núcleo? Mira qué te recoge en [[link:resort:costa-teguise|Costa Teguise]], [[link:resort:puerto-del-carmen|Puerto del Carmen]] y [[link:resort:playa-blanca|Playa Blanca]], o ve a [[link:tours|todas las excursiones con recogida]].</p>`,
      faqs: [
        ["¿Se puede uno mover por Lanzarote sin coche?", "Sí. Las guaguas y los taxis cubren pueblos y playas, y las excursiones con recogida en el hotel llegan a los sitios difíciles por tu cuenta, como Timanfaya y el norte. Mucha gente no alquila coche."],
        ["¿Las excursiones incluyen recogida en el hotel?", "La mayoría de excursiones de isla, de cuevas y días de barco incluyen recogida en los principales núcleos. El punto y la hora exactos se confirman en tu e-ticket al reservar."],
        ["¿Cómo visito Timanfaya sin coche?", "No puedes conducir la ruta de los volcanes ni con coche: se accede con la guagua del parque o en una excursión organizada. Una excursión de isla con recogida es lo más sencillo, y suele incluir también el norte y una parada en La Geria."],
        ["¿Guaguas o excursiones en Lanzarote?", "Las guaguas son muy económicas para playas y pueblos cerca de tu núcleo. Para los volcanes, el norte y las otras islas, las excursiones con transporte incluido ahorran tiempo y llegan a sitios mal comunicados."]
      ]
    }
  },

  {
    slug: "is-lanzarote-worth-visiting",
    en: {
      title: "Is Lanzarote Worth Visiting? An Honest Local Answer (2026)",
      h1: "Is Lanzarote Worth Visiting?",
      meta: "Is Lanzarote worth visiting in 2026? An honest answer from a local agency: who loves it, who doesn't, the weather, the volcanoes, the beaches and what to actually do.",
      lead: "We are a local agency, so of course we think so — but here is the honest version: who Lanzarote is perfect for, who might find it too quiet, and what makes it worth the trip.",
      body: `
<h2>The short answer</h2>
<p>Yes — if you come for sunshine almost year-round, otherworldly volcanic landscapes and a slower, lower-rise kind of resort holiday. It is one of the few places where the scenery alone justifies the flight. If you need big nightlife and tall-tower resorts, you may prefer elsewhere in the Canaries.</p>
<h2>What makes Lanzarote special</h2>
<ul>
<li><strong>The volcanoes.</strong> Timanfaya looks like another planet, and nowhere else in Europe is like it.</li>
<li><strong>The weather.</strong> Warm and dry almost all year — a genuine winter-sun island.</li>
<li><strong>César Manrique.</strong> One artist shaped the whole island's look; low-rise, white-walled and surprisingly tasteful for a holiday destination.</li>
<li><strong>The beaches and the water.</strong> From Papagayo's golden coves to year-round dolphins offshore.</li>
</ul>
<p>The best single way to see why is a guided island day.</p>
[[tours:lanzarotes-highlights-tour,lanzarote-grand-tour,half-day-volcanoes-tour-2]]
<h2>Who will love Lanzarote</h2>
<p>Families, couples, walkers, photographers, watersports fans and anyone after winter sun. There is enough to do for a week without it ever feeling hectic. See [[link:guide:things-to-do-lanzarote|things to do]] and, with children, [[link:guide:lanzarote-excursions-with-kids|Lanzarote with kids]].</p>
<h2>Who might not</h2>
<p>If your ideal holiday is a huge resort strip with non-stop nightlife, Lanzarote is deliberately low-key. It is windy by nature, too — great for windsurfing, occasionally a factor for boat trips (we plan around it).</p>
<h2>Is it worth it for a short trip or in winter?</h2>
<p>Yes to both. Even three or four days covers the essentials, and the island is one of Europe's most reliable winter-sun spots — most excursions run all year. See [[link:guide:lanzarote-excursions-in-winter|Lanzarote in winter]] and the [[link:guide:lanzarote-7-day-itinerary|7-day itinerary]] if you have longer.</p>
[[tours:la-graciosa-all-inclusive-catamaran-cruise,sunset-catamaran-dolphins,caves-express]]`,
      faqs: [
        ["Is Lanzarote worth visiting?", "For most visitors, yes — especially for the volcanic scenery, reliable warm weather and relaxed low-rise resorts. It is one of Europe's best winter-sun islands. It suits people who want nature and calm more than big nightlife."],
        ["Is Lanzarote boring?", "It is quieter and lower-rise than many resort destinations by design, but far from boring: volcano tours, boat trips, water sports, beaches, markets and day trips to other islands easily fill a week."],
        ["Is Lanzarote too windy?", "Lanzarote is breezy year-round, which is great for windsurfing and keeps summer comfortable. It can occasionally affect open-water boat trips, so we suggest booking boat days early in your stay for flexibility."],
        ["Is Lanzarote good in winter?", "Yes — it is one of the most reliable winter-sun destinations in Europe, with mild, dry days from November to March and most excursions running all year."]
      ]
    },
    es: {
      title: "¿Merece la pena ir a Lanzarote? Respuesta local honesta (2026)",
      h1: "¿Merece la pena ir a Lanzarote?",
      meta: "¿Merece la pena Lanzarote en 2026? Respuesta honesta de una agencia local: a quién le encanta, a quién no, el clima, los volcanes, las playas y qué hacer.",
      lead: "Somos una agencia local, así que claro que lo pensamos, pero aquí va la versión honesta: para quién es perfecta Lanzarote, a quién le puede parecer demasiado tranquila y qué hace que merezca el viaje.",
      body: `
<h2>Respuesta rápida</h2>
<p>Sí, si vienes por el sol casi todo el año, los paisajes volcánicos de otro mundo y un tipo de vacaciones más tranquilo y de baja altura. Es de los pocos sitios donde el paisaje por sí solo justifica el vuelo. Si buscas mucha marcha y resorts de torres altas, quizá prefieras otro sitio de Canarias.</p>
<h2>Qué hace especial a Lanzarote</h2>
<ul>
<li><strong>Los volcanes.</strong> Timanfaya parece otro planeta, y no hay nada igual en Europa.</li>
<li><strong>El clima.</strong> Cálido y seco casi todo el año: una auténtica isla de sol de invierno.</li>
<li><strong>César Manrique.</strong> Un artista dio forma a toda la isla: baja, de muros blancos y con sorprendente buen gusto para un destino de vacaciones.</li>
<li><strong>Las playas y el agua.</strong> De las calas doradas de Papagayo a los delfines todo el año frente a la costa.</li>
</ul>
<p>La mejor forma de verlo en un solo día es una excursión de isla con guía.</p>
[[tours:lanzarotes-highlights-tour,lanzarote-grand-tour,half-day-volcanoes-tour-2]]
<h2>A quién le encantará</h2>
<p>Familias, parejas, senderistas, fotógrafos, aficionados a los deportes acuáticos y cualquiera que busque sol de invierno. Hay de sobra para una semana sin agobios. Mira [[link:guide:things-to-do-lanzarote|qué hacer]] y, con niños, [[link:guide:lanzarote-excursions-with-kids|Lanzarote con niños]].</p>
<h2>A quién quizá no</h2>
<p>Si tu vacación ideal es un gran paseo de resort con marcha sin parar, Lanzarote es tranquila a propósito. Además es ventosa por naturaleza: genial para el windsurf y, a veces, un factor en los barcos (lo planificamos).</p>
<h2>¿Merece la pena pocos días o en invierno?</h2>
<p>Sí a las dos. Hasta tres o cuatro días cubren lo esencial, y la isla es de los destinos de sol de invierno más fiables de Europa: casi todas las excursiones salen todo el año. Mira [[link:guide:lanzarote-excursions-in-winter|Lanzarote en invierno]] y el [[link:guide:lanzarote-7-day-itinerary|itinerario de 7 días]] si tienes más tiempo.</p>
[[tours:la-graciosa-all-inclusive-catamaran-cruise,sunset-catamaran-dolphins,caves-express]]`,
      faqs: [
        ["¿Merece la pena ir a Lanzarote?", "Para la mayoría, sí, sobre todo por el paisaje volcánico, el clima cálido y fiable y los núcleos tranquilos de baja altura. Es una de las mejores islas de sol de invierno de Europa. Va con quien quiere naturaleza y calma más que mucha marcha."],
        ["¿Lanzarote es aburrida?", "Es más tranquila y de menor altura que muchos destinos de resort, a propósito, pero lejos de aburrida: volcanes, barcos, deportes acuáticos, playas, mercadillos y excursiones a otras islas llenan una semana con facilidad."],
        ["¿Hace demasiado viento en Lanzarote?", "Lanzarote tiene brisa todo el año, lo que es genial para el windsurf y hace el verano más llevadero. A veces afecta a los barcos de mar abierto, así que recomendamos reservar los días de barco al principio de la estancia para tener flexibilidad."],
        ["¿Lanzarote está bien en invierno?", "Sí: es de los destinos de sol de invierno más fiables de Europa, con días suaves y secos de noviembre a marzo y casi todas las excursiones en funcionamiento todo el año."]
      ]
    }
  },

  {
    slug: "lanzarote-volcano-tours",
    pillar: true,
    en: {
      title: "Lanzarote Volcano Tours 2026: Which Timanfaya Tour Should You Choose?",
      h1: "Lanzarote Volcano Tours: Which Timanfaya Tour Should You Choose?",
      meta: "Compare Lanzarote's Timanfaya volcano tours for 2026 by a local agency: half-day vs full-day vs the complete island day — what each covers, how long, and which is right for you.",
      lead: "Timanfaya is the reason most people come to Lanzarote, and you cannot drive the volcano route yourself — so a tour is the way in. The catch is there are several, and they are not the same. Here is exactly what each covers and which to pick.",
      body: `
<h2>Quick answer</h2>
<ul>
<li><strong>First time on the island, want the full picture:</strong> the <strong>Highlights Tour</strong> (8 hours) — Timanfaya plus the Cueva de los Verdes and Jameos del Agua caves in one day.</li>
<li><strong>Want Timanfaya done properly without a huge day:</strong> the full-day <strong>Timanfaya Volcano Tour</strong> or the <strong>Grand Tour</strong> (7 hours) — volcanoes, the geyser demonstrations, La Geria wine country and camel country.</li>
<li><strong>Short on time or budget:</strong> the <strong>Half Day / Short South</strong> volcano tour (5 hours) — the Timanfaya essentials and back.</li>
</ul>
<h2>The Timanfaya tours compared</h2>
<table>
<thead><tr><th>Tour</th><th>Length</th><th>What it covers</th><th>Best for</th></tr></thead>
<tbody>
<tr><td>Half Day / Short South Volcano</td><td>~5 hours</td><td>Timanfaya National Park, La Geria, optional camel ride</td><td>A quick, affordable volcano fix</td></tr>
<tr><td>Timanfaya Volcano Tour (full day)</td><td>~7 hours</td><td>Timanfaya, geyser demos, El Diablo, Green Lagoon, wine stop</td><td>Doing Timanfaya in depth</td></tr>
<tr><td>Grand Tour</td><td>~7 hours</td><td>Timanfaya, Green Lake, camel country, wine, Jameos del Agua</td><td>Volcanoes plus a taste of the north</td></tr>
<tr><td>Highlights Tour</td><td>~8 hours</td><td>Timanfaya, Cueva de los Verdes, Jameos del Agua</td><td>The complete first-visit overview</td></tr>
</tbody>
</table>
<h2>Half-day Timanfaya (Short South / Half Day Volcanoes)</h2>
<p>The quickest way to see the volcanoes: priority entry to Timanfaya, the geothermal demonstrations, a stop in the La Geria wine valley and back by lunchtime, with an optional camel ride. Ideal if you only have a spare morning or want to keep one day free for the beach.</p>
[[tours:short-south-tour-volcano,half-day-volcanoes-tour-2]]
<h2>Full-day Timanfaya (Timanfaya Volcano Tour / Grand Tour)</h2>
<p>A fuller day built around the volcanoes: the geyser and heat demonstrations, the restaurant at El Diablo, the striking Green Lagoon at El Golfo and the vineyards of La Geria. The Grand Tour adds the Jameos del Agua cave so you get a flavour of the north too.</p>
[[tours:full-day-volcanoes,lanzarote-grand-tour]]
<h2>The complete island day (Highlights Tour)</h2>
<p>If you only do one big tour all week, this is it — Timanfaya plus the two great lava caves of the north, the Cueva de los Verdes and César Manrique's Jameos del Agua, in a single guided day. The best single overview of what makes Lanzarote unique.</p>
[[tours:lanzarotes-highlights-tour]]
<h2>Caves and the north (great companions)</h2>
<p>Already done the volcanoes, or visiting on a windy day? These focus on the lava caves and the island's culture and scenery rather than Timanfaya.</p>
[[tours:caves-express,coast-2-coast]]
<h2>Good to know before you book</h2>
<ul>
<li><strong>You cannot drive through Timanfaya.</strong> Private cars are not allowed on the volcano route; access is on the park coach or an organised tour.</li>
<li><strong>Camel rides are optional and paid separately</strong> at the camel station — a short ride up the ash slopes, not included in the tour price.</li>
<li><strong>Lunch</strong> is usually not included (there is a stop); El Diablo, designed by César Manrique, grills over volcanic heat.</li>
<li><strong>Bring</strong> sun cream, water, sturdy shoes and a light layer — it can be breezy on the high ground.</li>
</ul>
<p>Not sure? Compare everything in [[link:guide:things-to-do-lanzarote|things to do in Lanzarote]], see the full [[link:guide:best-excursions-in-lanzarote|best excursions]], or ask our assistant to match a tour to your group.</p>`,
      faqs: [
        ["Which Timanfaya tour is best?", "For a first visit, the Highlights Tour — it covers Timanfaya plus the Cueva de los Verdes and Jameos del Agua caves in one day. If you only want the volcanoes, the full-day Timanfaya Volcano Tour; if you are short on time, the half-day Short South tour."],
        ["Can you drive through Timanfaya National Park yourself?", "No. Private vehicles are not allowed on the volcano route to protect the park. You visit on the park's own coach (included in the organised tours) or on a guided excursion with hotel pickup."],
        ["Is the camel ride included in the volcano tour?", "No — the camel ride at Timanfaya is optional and paid separately at the camel station. It is a short ride up the ash slopes and is not part of the tour price."],
        ["How long is a Lanzarote volcano tour?", "Half-day volcano tours run about 5 hours; full-day Timanfaya and Grand tours about 7 hours; the complete Highlights Tour about 8 hours. All include hotel pickup from the main resorts."],
        ["Do volcano tours include lunch?", "Usually not — there is a lunch stop you pay for separately, often at the El Diablo restaurant inside the park, which grills food over the volcano's natural heat."]
      ]
    },
    es: {
      title: "Excursiones a los volcanes de Lanzarote 2026: ¿qué tour de Timanfaya elegir?",
      h1: "Excursiones a los volcanes de Lanzarote: ¿qué tour de Timanfaya elegir?",
      meta: "Compara las excursiones a Timanfaya en Lanzarote para 2026 por una agencia local: media jornada, día completo o el día de isla completo — qué incluye cada una y cuál te conviene.",
      lead: "Timanfaya es el motivo por el que casi todos vienen a Lanzarote, y no puedes recorrer la ruta de los volcanes con tu coche, así que la excursión es la vía de entrada. El detalle es que hay varias y no son iguales. Esto es lo que cubre cada una y cuál elegir.",
      body: `
<h2>Respuesta rápida</h2>
<ul>
<li><strong>Primera vez y quieres verlo todo:</strong> el <strong>Highlights (Lo Mejor de Lanzarote)</strong> (8 horas): Timanfaya más las cuevas Cueva de los Verdes y Jameos del Agua en un día.</li>
<li><strong>Quieres Timanfaya bien, sin un día enorme:</strong> el <strong>Timanfaya Volcano Tour</strong> de día completo o el <strong>Grand Tour</strong> (7 horas): volcanes, las demostraciones geotérmicas, el viñedo de La Geria y la zona de los camellos.</li>
<li><strong>Poco tiempo o presupuesto:</strong> el tour de volcanes de <strong>media jornada / Short South</strong> (5 horas): lo esencial de Timanfaya y de vuelta.</li>
</ul>
<h2>Las excursiones a Timanfaya comparadas</h2>
<table>
<thead><tr><th>Excursión</th><th>Duración</th><th>Qué incluye</th><th>Ideal para</th></tr></thead>
<tbody>
<tr><td>Media jornada / Short South Volcano</td><td>~5 horas</td><td>Parque Nacional de Timanfaya, La Geria, camello opcional</td><td>Un plan de volcanes rápido y económico</td></tr>
<tr><td>Timanfaya Volcano Tour (día completo)</td><td>~7 horas</td><td>Timanfaya, demostraciones, El Diablo, el Lago Verde, parada de vino</td><td>Ver Timanfaya a fondo</td></tr>
<tr><td>Grand Tour</td><td>~7 horas</td><td>Timanfaya, Lago Verde, camellos, vino, Jameos del Agua</td><td>Volcanes con una muestra del norte</td></tr>
<tr><td>Highlights (Lo Mejor de Lanzarote)</td><td>~8 horas</td><td>Timanfaya, Cueva de los Verdes, Jameos del Agua</td><td>La visión completa de la primera visita</td></tr>
</tbody>
</table>
<h2>Timanfaya de media jornada (Short South / Media jornada)</h2>
<p>La forma más rápida de ver los volcanes: entrada preferente a Timanfaya, las demostraciones geotérmicas, una parada en el valle del vino de La Geria y de vuelta a mediodía, con camello opcional. Ideal si solo tienes una mañana o quieres dejar un día libre para la playa.</p>
[[tours:short-south-tour-volcano,half-day-volcanoes-tour-2]]
<h2>Timanfaya de día completo (Timanfaya Volcano Tour / Grand Tour)</h2>
<p>Un día más completo en torno a los volcanes: las demostraciones de calor y géiser, el restaurante de El Diablo, el llamativo Lago Verde de El Golfo y los viñedos de La Geria. El Grand Tour añade la cueva de los Jameos del Agua para que pruebes también el norte.</p>
[[tours:full-day-volcanoes,lanzarote-grand-tour]]
<h2>El día de isla completo (Highlights)</h2>
<p>Si solo haces un gran tour en toda la semana, que sea este: Timanfaya más las dos grandes cuevas de lava del norte, la Cueva de los Verdes y los Jameos del Agua de César Manrique, en un solo día con guía. La mejor visión de conjunto de lo que hace única a Lanzarote.</p>
[[tours:lanzarotes-highlights-tour]]
<h2>Cuevas y norte (buenos complementos)</h2>
<p>¿Ya has hecho los volcanes, o vienes un día de viento? Estas se centran en las cuevas de lava y en la cultura y el paisaje de la isla, más que en Timanfaya.</p>
[[tours:caves-express,coast-2-coast]]
<h2>Antes de reservar</h2>
<ul>
<li><strong>No puedes atravesar Timanfaya en coche.</strong> No se permiten vehículos privados en la ruta de los volcanes; se accede con la guagua del parque o en una excursión organizada.</li>
<li><strong>El paseo en camello es opcional y se paga aparte</strong> en la estación de camellos: un paseo corto por las laderas de ceniza, no incluido en el precio.</li>
<li><strong>La comida</strong> normalmente no está incluida (hay una parada); El Diablo, diseñado por César Manrique, asa sobre el calor volcánico.</li>
<li><strong>Lleva</strong> protector solar, agua, calzado cómodo y una capa ligera: en lo alto corre la brisa.</li>
</ul>
<p>¿Dudas? Compara todo en [[link:guide:things-to-do-lanzarote|qué hacer en Lanzarote]], mira las [[link:guide:best-excursions-in-lanzarote|mejores excursiones]] o pide a nuestro asistente que te recomiende según tu grupo.</p>`,
      faqs: [
        ["¿Cuál es la mejor excursión a Timanfaya?", "Para una primera visita, el Highlights: cubre Timanfaya más las cuevas Cueva de los Verdes y Jameos del Agua en un día. Si solo quieres los volcanes, el Timanfaya de día completo; si vas justo de tiempo, el Short South de media jornada."],
        ["¿Se puede atravesar el Parque Nacional de Timanfaya en coche?", "No. No se permiten vehículos privados en la ruta de los volcanes para proteger el parque. Se visita con la guagua del parque (incluida en las excursiones organizadas) o en una excursión con recogida en el hotel."],
        ["¿El paseo en camello está incluido en la excursión?", "No: el paseo en camello en Timanfaya es opcional y se paga aparte en la estación de camellos. Es un paseo corto por las laderas de ceniza y no forma parte del precio."],
        ["¿Cuánto dura una excursión a los volcanes?", "Las de media jornada duran unas 5 horas; las de Timanfaya y Grand Tour de día completo unas 7; el Highlights completo unas 8. Todas incluyen recogida en el hotel en los principales núcleos."],
        ["¿Las excursiones a los volcanes incluyen comida?", "Normalmente no: hay una parada para comer que se paga aparte, a menudo en el restaurante El Diablo dentro del parque, que asa la comida con el calor natural del volcán."]
      ]
    }
  },

  {
    slug: "lanzarote-3-day-itinerary",
    en: {
      title: "3 Days in Lanzarote: The Perfect Short Itinerary (2026)",
      h1: "3 Days in Lanzarote: The Perfect Short Itinerary",
      meta: "A local 3-day Lanzarote itinerary for 2026: the volcanoes, a boat day and a beach or adventure day — the essentials done well, with the excursions to book.",
      lead: "Three days is enough to see the best of Lanzarote if you pick well. This is the short, high-value plan we give guests on a long weekend: one island day, one boat day, one free day — no rushing.",
      body: `
<h2>Day 1 — The volcanoes and the island</h2>
<p>Start with the big one. A guided island day covers Timanfaya and the north so the island makes sense from the off. Not sure which to pick? See the [[link:guide:lanzarote-volcano-tours|volcano tours comparison]].</p>
[[tours:lanzarotes-highlights-tour,half-day-volcanoes-tour-2,lanzarote-grand-tour]]
<h2>Day 2 — A day on the water</h2>
<p>Get out on the Atlantic: La Graciosa for beaches, Lobos for wildlife, or a Papagayo catamaran. Full help in the [[link:guide:best-catamaran-trips-lanzarote|catamaran trips guide]].</p>
[[tours:la-graciosa-all-inclusive-catamaran-cruise,lobos-island-dolphins-cruise,papagayo-all-inclusive-catamaran-cruise]]
<h2>Day 3 — Your choice: beach or adventure</h2>
<p>On your last day, do what you came for. Relax at Papagayo or your resort beach (see [[link:guide:best-beaches-lanzarote|best beaches]]), or add adrenaline with a buggy or jet ski. Finish with a sunset catamaran.</p>
[[tours:buggy-tour-maverick-can-am-trail,jet-ski-lanzarote-20-minute-express-jet-ski-rental,sunset-catamaran-dolphins]]
<h2>Tips for a short stay</h2>
<ul>
<li>Book the island day and boat day <strong>as soon as you arrive</strong> — on three days there is no slack if they sell out.</li>
<li>All excursions include hotel pickup and <strong>free cancellation up to 24 hours before</strong>.</li>
<li>Staying longer? See the [[link:guide:lanzarote-7-day-itinerary|7-day itinerary]].</li>
</ul>`,
      faqs: [
        ["Is 3 days enough for Lanzarote?", "Yes, for the essentials. Three days comfortably covers one island/volcano day, one boat day and a beach or adventure day. For the other islands and more beaches, give it a week."],
        ["What should I not miss on a short Lanzarote trip?", "Timanfaya (on a guided island tour, since you cannot drive it yourself) and one boat day to La Graciosa, Lobos or Papagayo. Add a sunset catamaran if you have an evening free."],
        ["Should I book excursions before I arrive?", "On a short stay, yes — book the island day and boat day early so they do not sell out while you are there. You can reserve with a deposit and cancel free up to 24 hours before."]
      ]
    },
    es: {
      title: "3 días en Lanzarote: el itinerario corto perfecto (2026)",
      h1: "3 días en Lanzarote: el itinerario corto perfecto",
      meta: "Itinerario local de 3 días por Lanzarote para 2026: los volcanes, un día de barco y un día de playa o aventura — lo esencial bien hecho, con las excursiones que reservar.",
      lead: "Tres días bastan para ver lo mejor de Lanzarote si eliges bien. Este es el plan corto y de alto valor que damos a quien viene un fin de semana largo: un día de isla, un día de barco y un día libre, sin prisas.",
      body: `
<h2>Día 1 — Los volcanes y la isla</h2>
<p>Empieza por lo grande. Un día de isla con guía cubre Timanfaya y el norte para que la isla cobre sentido desde el principio. ¿Dudas de cuál? Mira la [[link:guide:lanzarote-volcano-tours|comparativa de excursiones a los volcanes]].</p>
[[tours:lanzarotes-highlights-tour,half-day-volcanoes-tour-2,lanzarote-grand-tour]]
<h2>Día 2 — Un día en el agua</h2>
<p>Sal al Atlántico: La Graciosa por las playas, Lobos por la fauna o un catamarán a Papagayo. Toda la ayuda en la [[link:guide:best-catamaran-trips-lanzarote|guía de catamaranes]].</p>
[[tours:la-graciosa-all-inclusive-catamaran-cruise,lobos-island-dolphins-cruise,papagayo-all-inclusive-catamaran-cruise]]
<h2>Día 3 — Tú eliges: playa o aventura</h2>
<p>El último día, haz lo que viniste a hacer. Relájate en Papagayo o en la playa de tu zona (mira [[link:guide:best-beaches-lanzarote|mejores playas]]), o añade adrenalina con un buggy o una moto de agua. Termina con un catamarán al atardecer.</p>
[[tours:buggy-tour-maverick-can-am-trail,jet-ski-lanzarote-20-minute-express-jet-ski-rental,sunset-catamaran-dolphins]]
<h2>Consejos para una estancia corta</h2>
<ul>
<li>Reserva el día de isla y el de barco <strong>nada más llegar</strong>: en tres días no hay margen si se agotan.</li>
<li>Todas las excursiones incluyen recogida en el hotel y <strong>cancelación gratuita hasta 24 horas antes</strong>.</li>
<li>¿Te quedas más? Mira el [[link:guide:lanzarote-7-day-itinerary|itinerario de 7 días]].</li>
</ul>`,
      faqs: [
        ["¿Tres días son suficientes para Lanzarote?", "Sí, para lo esencial. Tres días cubren con holgura un día de isla/volcanes, un día de barco y un día de playa o aventura. Para las otras islas y más playas, mejor una semana."],
        ["¿Qué no puedo perderme en un viaje corto a Lanzarote?", "Timanfaya (en una excursión de isla con guía, ya que no se puede conducir) y un día de barco a La Graciosa, Lobos o Papagayo. Añade un catamarán al atardecer si tienes una tarde libre."],
        ["¿Reservo las excursiones antes de llegar?", "En una estancia corta, sí: reserva el día de isla y el de barco pronto para que no se agoten. Puedes reservar con depósito y cancelar gratis hasta 24 horas antes."]
      ]
    }
  },

  {
    slug: "lanzarote-in-november",
    en: {
      title: "Lanzarote in November 2026: Weather & the Best Things to Do",
      h1: "Lanzarote in November: Weather & Things to Do",
      meta: "Lanzarote in November 2026: what the weather is really like, what to pack, and the best things to do and excursions that run — winter sun from a local agency.",
      lead: "November is one of the island's quiet secrets: warm days, thin crowds and almost everything still open. Here is what to expect from the weather and the excursions worth doing.",
      body: `
<h2>What's the weather like in Lanzarote in November?</h2>
<p>Mild and usually dry. Daytime highs typically sit in the low-to-mid 20s °C, the sea is still comfortable for swimming, and the island gets far less rain than northern Europe. It is breezy — Lanzarote always is — and evenings are cooler, so pack a light layer. In short: proper winter sun.</p>
<h2>Is November a good time to visit?</h2>
<p>Yes, especially if you want warmth without the summer crowds or prices. The volcano tours, caves, buggies and most boat trips run all through November. Open-water boat days can occasionally be moved if the wind is up, so book them early in your stay — see [[link:guide:windy-day-lanzarote-boat-cancelled|what to do on a windy day]].</p>
<h2>Best things to do in November</h2>
<p>The island days are at their best in the clear autumn light, and the water is still warm enough for a boat day.</p>
[[tours:lanzarotes-highlights-tour,la-graciosa-all-inclusive-catamaran-cruise,half-day-volcanoes-tour-2]]
<h2>Sunset comes early — make the most of it</h2>
<p>With shorter days, sunset catamarans sail earlier in the afternoon, which makes them an easy pre-dinner plan.</p>
[[tours:sunset-catamaran-dolphins,sunset-dolphins-cruise]]
<h2>If the wind blows</h2>
<p>Lanzarote is windy by nature, and November is no exception. Land tours and the caves are reliable all month.</p>
[[tours:caves-express,buggy-tour-maverick-can-am-trail]]
<h2>What to pack for November</h2>
<ul>
<li>Summer clothes for the day, plus a light jacket or jumper for the evening and the boat.</li>
<li>Sun cream — the sun is still strong.</li>
<li>Swimwear: the sea stays swimmable.</li>
</ul>
<p>More ideas any time of year in [[link:guide:things-to-do-lanzarote|things to do in Lanzarote]], and see [[link:guide:lanzarote-excursions-in-winter|Lanzarote in winter]] for December onwards.</p>`,
      faqs: [
        ["What is the weather like in Lanzarote in November?", "Mild and mostly dry, with daytime highs typically in the low-to-mid 20s °C and a sea still warm enough to swim. It is breezy and evenings are cooler, so bring a light layer. It is one of Europe's most reliable winter-sun spots."],
        ["Is November a good time to visit Lanzarote?", "Yes — warm, far quieter than summer, cheaper, and with almost all excursions still running. Just book open-water boat trips early in your stay in case wind moves a date."],
        ["Can you still swim and do boat trips in November?", "Yes. The sea stays comfortable for swimming and boat trips run all month. Occasionally a windy day moves an open-water sailing, which is why we suggest booking boat days early."],
        ["What should I pack for Lanzarote in November?", "Summer clothes for the day, a light jacket or jumper for evenings and the boat, sun cream and swimwear. Days are warm but evenings and the sea breeze are cooler."]
      ]
    },
    es: {
      title: "Lanzarote en noviembre 2026: tiempo y las mejores cosas que hacer",
      h1: "Lanzarote en noviembre: tiempo y qué hacer",
      meta: "Lanzarote en noviembre 2026: cómo es el tiempo de verdad, qué llevar y las mejores cosas que hacer y excursiones que salen — sol de invierno por una agencia local.",
      lead: "Noviembre es uno de los secretos tranquilos de la isla: días cálidos, pocas colas y casi todo abierto. Esto es lo que puedes esperar del tiempo y las excursiones que merecen la pena.",
      body: `
<h2>¿Qué tiempo hace en Lanzarote en noviembre?</h2>
<p>Suave y normalmente seco. Las máximas de día suelen rondar los 22-25 °C, el mar sigue agradable para bañarse y llueve mucho menos que en el norte de Europa. Hay brisa —Lanzarote siempre la tiene— y las noches son más frescas, así que lleva una capa ligera. En resumen: auténtico sol de invierno.</p>
<h2>¿Es buena época para visitarla?</h2>
<p>Sí, sobre todo si quieres calor sin las colas ni los precios del verano. Los volcanes, las cuevas, los buggies y casi todos los barcos salen todo noviembre. Los días de barco de mar abierto a veces se mueven si sopla viento, así que resérvalos al principio de la estancia; mira [[link:guide:windy-day-lanzarote-boat-cancelled|qué hacer un día de viento]].</p>
<h2>Las mejores cosas que hacer en noviembre</h2>
<p>Los días de isla lucen al máximo con la luz limpia del otoño, y el agua sigue lo bastante cálida para un día de barco.</p>
[[tours:lanzarotes-highlights-tour,la-graciosa-all-inclusive-catamaran-cruise,half-day-volcanoes-tour-2]]
<h2>Anochece pronto: aprovéchalo</h2>
<p>Con días más cortos, los catamaranes al atardecer salen antes por la tarde, lo que los convierte en un plan fácil antes de cenar.</p>
[[tours:sunset-catamaran-dolphins,sunset-dolphins-cruise]]
<h2>Si sopla el viento</h2>
<p>Lanzarote es ventosa por naturaleza, y noviembre no es excepción. Las excursiones de tierra y las cuevas son fiables todo el mes.</p>
[[tours:caves-express,buggy-tour-maverick-can-am-trail]]
<h2>Qué llevar en noviembre</h2>
<ul>
<li>Ropa de verano para el día y una chaqueta o jersey ligero para la noche y el barco.</li>
<li>Protector solar: el sol sigue siendo fuerte.</li>
<li>Bañador: el mar se puede disfrutar.</li>
</ul>
<p>Más ideas en cualquier época en [[link:guide:things-to-do-lanzarote|qué hacer en Lanzarote]], y mira [[link:guide:lanzarote-excursions-in-winter|Lanzarote en invierno]] para diciembre en adelante.</p>`,
      faqs: [
        ["¿Qué tiempo hace en Lanzarote en noviembre?", "Suave y casi siempre seco, con máximas de día en torno a 22-25 °C y un mar todavía templado para bañarse. Hay brisa y las noches son más frescas, así que lleva una capa ligera. Es de los destinos de sol de invierno más fiables de Europa."],
        ["¿Es noviembre buena época para ir a Lanzarote?", "Sí: cálido, mucho más tranquilo que en verano, más barato y con casi todas las excursiones en marcha. Solo reserva los barcos de mar abierto al principio de la estancia por si el viento mueve una fecha."],
        ["¿Se puede uno bañar y hacer barcos en noviembre?", "Sí. El mar sigue agradable para bañarse y los barcos salen todo el mes. A veces un día de viento mueve una salida de mar abierto, por eso recomendamos reservar los días de barco pronto."],
        ["¿Qué llevar a Lanzarote en noviembre?", "Ropa de verano para el día, una chaqueta o jersey ligero para la noche y el barco, protector solar y bañador. Los días son cálidos, pero las noches y la brisa del mar son más frescas."]
      ]
    }
  },

  {
    slug: "arrecife-cruise-port",
    en: {
      title: "Arrecife & the Cruise Port: Things to Do in Lanzarote's Capital (2026)",
      h1: "Arrecife & the Cruise Port: Things to Do in Lanzarote's Capital",
      meta: "What to do in Arrecife, Lanzarote's capital and cruise port, in 2026: the Charco de San Ginés, the castles, the town beach and markets — plus how to fill a cruise stop.",
      lead: "Most visitors pass straight through Arrecife, but Lanzarote's capital and cruise port has an easy half-day of its own — a lagoon in the middle of town, two sea castles and a proper local beach. Here is what to see, and how to make the most of a port day.",
      body: `
<h2>Arrived on a cruise?</h2>
<p>Ships dock at Puerto de los Mármoles, a short ride from the centre. For the big island sights — Timanfaya, the caves — you'll want an organised excursion, since you cannot drive the volcano route yourself and time is tight. Our [[link:guide:lanzarote-shore-excursions-cruise-port|shore excursions from Arrecife cruise port]] guide explains which tours fit a port day; these shorter ones are the usual picks.</p>
[[tours:half-day-volcanoes-tour-2,caves-express,short-south-tour-volcano]]
<h2>Things to do in Arrecife town</h2>
<p>If you're staying in town or have a few hours to spare, the centre is flat and walkable:</p>
<ul>
<li><strong>Charco de San Ginés</strong> — a tidal lagoon ringed by whitewashed fishermen's houses and cafés, right in the middle of the city. The prettiest corner of Arrecife.</li>
<li><strong>Castillo de San Gabriel</strong> — a 16th-century fort on an islet, reached by the little <strong>Puente de las Bolas</strong> drawbridge, with a small history museum.</li>
<li><strong>Castillo de San José & MIAC</strong> — a seafront fortress that César Manrique turned into the International Museum of Contemporary Art, with a dramatic restaurant below.</li>
<li><strong>Playa del Reducto</strong> — a calm, Blue-Flag town beach, golden sand and shallow water, an easy walk from the centre.</li>
<li><strong>Calle León y Castillo</strong> — the main shopping street, plus the Saturday market and the Gran Hotel's rooftop bar for the best view over the city.</li>
</ul>
<h2>Beyond the town</h2>
<p>Arrecife is a good base for a meal and a stroll, but Lanzarote's headline sights are out on the island. The volcanoes in particular need a tour — see which to choose in our [[link:guide:lanzarote-volcano-tours|volcano tours guide]], or browse everything in [[link:guide:things-to-do-lanzarote|things to do in Lanzarote]].</p>
<h2>Getting around</h2>
<p>The centre is walkable and the bus hub links Arrecife to all the resorts and the airport. For the island sights, excursions with pickup are the simplest option — see [[link:guide:lanzarote-without-a-car|exploring Lanzarote without a car]].</p>`,
      faqs: [
        ["What is there to do in Arrecife, Lanzarote?", "Walk the Charco de San Ginés lagoon, cross the drawbridge to the Castillo de San Gabriel, visit the MIAC modern-art museum in the Castillo de San José, relax on Playa del Reducto and browse the shops and Saturday market. It's an easy half-day on foot."],
        ["What can you do on a cruise stop in Lanzarote?", "Short guided excursions to Timanfaya or the caves fit a port day, or you can explore Arrecife town on foot. See our shore-excursions guide for tours timed to cruise stops — and always confirm return times before booking."],
        ["Is Arrecife worth visiting?", "For a half-day, yes — the lagoon, the two castles and the town beach make a pleasant stroll and a good meal. Lanzarote's main attractions, though, are out on the island and best reached by tour."],
        ["How far is the cruise port from Arrecife centre?", "Puerto de los Mármoles is just outside the city, a short taxi or shuttle ride from the centre of Arrecife. Organised excursions pick up at the port."]
      ]
    },
    es: {
      title: "Arrecife y el puerto de cruceros: qué hacer en la capital de Lanzarote (2026)",
      h1: "Arrecife y el puerto de cruceros: qué hacer en la capital de Lanzarote",
      meta: "Qué hacer en Arrecife, capital y puerto de cruceros de Lanzarote, en 2026: el Charco de San Ginés, los castillos, la playa urbana y los mercadillos, y cómo aprovechar una escala.",
      lead: "Casi todos pasan de largo por Arrecife, pero la capital y puerto de cruceros de Lanzarote tiene su propia media jornada: una laguna en pleno centro, dos castillos junto al mar y una buena playa urbana. Esto es lo que ver y cómo aprovechar un día de escala.",
      body: `
<h2>¿Llegas en crucero?</h2>
<p>Los barcos atracan en el Puerto de los Mármoles, a un corto trayecto del centro. Para los grandes atractivos de la isla —Timanfaya, las cuevas— conviene una excursión organizada, ya que no se puede recorrer la ruta de los volcanes por tu cuenta y el tiempo es justo. Nuestra guía de [[link:guide:lanzarote-shore-excursions-cruise-port|excursiones desde el puerto de Arrecife]] explica qué tours encajan en un día de escala; estos, más cortos, son los habituales.</p>
[[tours:half-day-volcanoes-tour-2,caves-express,short-south-tour-volcano]]
<h2>Qué hacer en la ciudad de Arrecife</h2>
<p>Si te alojas en la ciudad o tienes unas horas, el centro es llano y se recorre a pie:</p>
<ul>
<li><strong>Charco de San Ginés</strong> — una laguna de marea rodeada de casas de pescadores encaladas y cafeterías, en pleno centro. El rincón más bonito de Arrecife.</li>
<li><strong>Castillo de San Gabriel</strong> — una fortaleza del siglo XVI en un islote, a la que se llega por el pequeño puente levadizo <strong>Puente de las Bolas</strong>, con un pequeño museo de historia.</li>
<li><strong>Castillo de San José y MIAC</strong> — una fortaleza junto al mar que César Manrique convirtió en el Museo Internacional de Arte Contemporáneo, con un restaurante espectacular debajo.</li>
<li><strong>Playa del Reducto</strong> — una playa urbana tranquila con bandera azul, arena dorada y agua poco profunda, a un paseo del centro.</li>
<li><strong>Calle León y Castillo</strong> — la principal calle comercial, además del mercadillo del sábado y la azotea del Gran Hotel para las mejores vistas de la ciudad.</li>
</ul>
<h2>Más allá de la ciudad</h2>
<p>Arrecife es buena base para comer y pasear, pero los grandes reclamos de Lanzarote están en la isla. Los volcanes, en especial, requieren una excursión: mira cuál elegir en nuestra [[link:guide:lanzarote-volcano-tours|guía de excursiones a los volcanes]], o ve todo en [[link:guide:things-to-do-lanzarote|qué hacer en Lanzarote]].</p>
<h2>Cómo moverse</h2>
<p>El centro se recorre a pie y la estación de guaguas conecta Arrecife con todos los núcleos y el aeropuerto. Para los atractivos de la isla, las excursiones con recogida son lo más sencillo: mira [[link:guide:lanzarote-without-a-car|Lanzarote sin coche]].</p>`,
      faqs: [
        ["¿Qué hacer en Arrecife, Lanzarote?", "Pasear el Charco de San Ginés, cruzar el puente levadizo al Castillo de San Gabriel, visitar el museo de arte MIAC en el Castillo de San José, relajarte en la Playa del Reducto y recorrer las tiendas y el mercadillo del sábado. Es una media jornada cómoda a pie."],
        ["¿Qué se puede hacer en una escala de crucero en Lanzarote?", "Excursiones cortas con guía a Timanfaya o las cuevas encajan en un día de escala, o puedes recorrer Arrecife a pie. Mira nuestra guía de excursiones desde el puerto para tours ajustados a las escalas, y confirma siempre las horas de regreso antes de reservar."],
        ["¿Merece la pena visitar Arrecife?", "Para una media jornada, sí: la laguna, los dos castillos y la playa urbana dan para un buen paseo y una buena comida. Los grandes atractivos de Lanzarote, eso sí, están en la isla y se ven mejor con una excursión."],
        ["¿A qué distancia está el puerto de cruceros del centro de Arrecife?", "El Puerto de los Mármoles está a las afueras de la ciudad, a un corto trayecto en taxi o lanzadera del centro de Arrecife. Las excursiones organizadas recogen en el puerto."]
      ]
    }
  }
];
