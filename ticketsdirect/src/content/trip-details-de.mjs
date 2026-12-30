// Translate a question only when the complete answer still matches.
// Existing editor translations take precedence over catalogue fallbacks.
const info = new Map([
  ["Free Cancellation", "Kostenlose Stornierung"],
  ["Up to 24 hours before", "Bis 24 Stunden vorher"],
  ["Time of Day", "Tageszeit"],
  ["Morning and Afternoon", "Vormittags und nachmittags"],
  ["Insurance Coverage", "Versicherungsschutz"],
  ["Yes", "Ja"],
  ["Pick-up & drop-off Included", "Abholung und Rückfahrt inbegriffen"],
  ["Only on the hotel pick-up included rate", "Nur im Tarif mit Hotelabholung"],
  ["Boarding time confirmed for each booking", "Einstiegszeit wird für jede Buchung bestätigt"],
  ["Daily · 09:40 or 14:00", "Täglich · 09:40 oder 14:00 Uhr"],
  ["Optional · €5 per person by prior arrangement", "Optional · 5 € pro Person nach vorheriger Vereinbarung"],
  ["09:00 / 12:00 / 15:00 · Subject to availability", "09:00 / 12:00 / 15:00 Uhr · Je nach Verfügbarkeit"],
  ["Included with the hotel pick-up option", "Bei Buchung mit Hotelabholung inbegriffen"],
  ["Thursday · 09:00–14:00", "Donnerstag · 09:00–14:00 Uhr"],
  ["Accident insurance included", "Unfallversicherung inbegriffen"],
  ["Transport included · Confirm the meeting point", "Transfer inbegriffen · Treffpunkt bestätigen"],
  ["Daily · Time subject to availability", "Täglich · Uhrzeit je nach Verfügbarkeit"],
  ["Optional · €5 per person from selected areas", "Optional · 5 € pro Person aus ausgewählten Orten"],
  ["Tuesday, Thursday and Saturday · Time subject to availability", "Dienstag, Donnerstag und Samstag · Uhrzeit je nach Verfügbarkeit"],
  ["Full day · Approx. 09:00–18:30", "Ganztägig · ca. 09:00–18:30 Uhr"],
  ["Up to 10 hours before", "Bis 10 Stunden vorher"],
  ["Morning and early afternoon", "Vormittags und am frühen Nachmittag"],
  ["No", "Nein"],
  ["Morning", "Vormittags"],
  ["Yes under conditions", "Ja, unter bestimmten Bedingungen"],
  ["Afternoon", "Nachmittags"],
  ["Night", "Nachts"],
  ["From some areas", "Von ausgewählten Orten"],
  ["Park by day · Country Night on a separate evening", "Parkbesuch tagsüber · Country-Abend an einem anderen Tag"],
  ["Park shuttle included · Country Night transfer costs extra in selected areas", "Shuttle zum Park inbegriffen · Transfer zum Country-Abend aus bestimmten Orten gegen Aufpreis"]
]);
const responses = [
  ["Where do we meet?","Meet at the DISA office in Costa Teguise 30 minutes before departure. The tour starts and ends in Costa Teguise.","Wo treffen wir uns?","Wir treffen uns 30 Minuten vor der Abfahrt am DISA-Büro in Costa Teguise. Die Tour beginnt und endet in Costa Teguise."],
  ["What are the departure times?","Daily departure times supplied by the operator (Canary Islands local time): 09:30, 12:00, 13:00, 15:30.","Wann sind die Abfahrtszeiten?","Laut Veranstalter sind die täglichen Abfahrten um 09:30, 12:00, 13:00 und 15:30 Uhr Ortszeit auf den Kanaren."],
  ["What are the departure times?","Daily departure times supplied by the operator (Canary Islands local time): 09:30, 14:30.","Wann sind die Abfahrtszeiten?","Laut Veranstalter sind die täglichen Abfahrten um 09:30 und 14:30 Uhr Ortszeit auf den Kanaren."],
  ["Where and what time will i get picked up?","We have Tours that start from Playa Blanca, Puerto del Carmen and Costa Teguise, we can also pick up in Arrecife, Playa Honda and Yaiza.","Wo und wann werde ich abgeholt?","Die Ausflüge starten in Playa Blanca, Puerto del Carmen und Costa Teguise. Eine Abholung ist auch in Arrecife, Playa Honda und Yaiza möglich."],
  ["How far are the pick up points?","Meeting Points tend to be within 5 to 10 minutes of walking distance if not across the road.","Wie weit ist es bis zum Abholpunkt?","Viele Abholpunkte liegen direkt auf der anderen Straßenseite oder sind in fünf bis zehn Minuten zu Fuß erreichbar."],
  ["Do we pick up at private BnB’s?","Not exactly, however we pick at your nearest bus stop or hotel, send us your exact location and we will provide you GPS indications to your nearest walking distance bus stop.","Werde ich auch an einer privaten Ferienunterkunft abgeholt?","Gib uns die genaue Adresse deiner Ferienunterkunft. Wir schicken dir die GPS-Daten der nächstgelegenen Haltestelle oder des Hotels, an dem du abgeholt wirst."],
  ["How long will I be in the bus.","Lanzarote is a tiny island. The most time you will be on the bus is only when going from North to the south, which takes approximately 50 minutes.","Wie lange bin ich im Bus unterwegs?","Der längste Abschnitt führt vom Norden in den Süden der Insel und dauert etwa 50 Minuten."],
  ["Where / when and how can i pay the balance ?","Customers have 2 options , you can either pay in full at the time of booking or you can pay at collection time, to our guides, payment can be done using credit card or cash.","Wo, wann und wie kann ich den Restbetrag bezahlen?","Du kannst bei der Buchung den gesamten Betrag bezahlen oder bei der Abholung in bar oder mit Kreditkarte bei der Reiseleitung zahlen."],
  ["Are there any toilets?","Yes, there are toilets at every stop we make.","Gibt es Toiletten?","Ja, an jedem Halt stehen Toiletten zur Verfügung."],
  ["Do we pick up at private BnB's?","Not exactly, however we do pick at your nearest bus stop or hotel, send us your exact location and we will provide you GPS indications to your nearest walking distance bus stop.","Werde ich auch an einer privaten Ferienunterkunft abgeholt?","Gib uns die genaue Adresse deiner Ferienunterkunft. Wir schicken dir die GPS-Daten der nächstgelegenen Haltestelle oder des Hotels, an dem du abgeholt wirst."],
  ["How far are the pickup points?","Meeting points tend to be within 5 to 10 minutes of walking distance if not across the road.","Wie weit ist es bis zum Abholpunkt?","Viele Abholpunkte liegen direkt auf der anderen Straßenseite oder sind in fünf bis zehn Minuten zu Fuß erreichbar."],
  ["Do we pick up at private BnBs?","Not exactly, however, we do pick up at your nearest bus stop or hotel. Send us your exact location, and we will provide you with GPS indications to your nearest walking distance bus stop.","Werde ich auch an einer privaten Ferienunterkunft abgeholt?","Gib uns die genaue Adresse deiner Ferienunterkunft. Wir schicken dir die GPS-Daten der nächstgelegenen Haltestelle oder des Hotels, an dem du abgeholt wirst."],
  ["Where / when and how can i pay the balance?","Customers have 2 options , you can either pay in full at the time of booking or you can pay at collection time, to our guides, payment can be done using credit card or cash.","Wo, wann und wie kann ich den Restbetrag bezahlen?","Du kannst bei der Buchung den gesamten Betrag bezahlen oder bei der Abholung in bar oder mit Kreditkarte bei der Reiseleitung zahlen."],
  ["Do I have free time?","Yes, at every stop, we give you at least 15 minutes to enjoy and explore the attractions without any rush.","Habe ich Zeit zur freien Verfügung?","Ja, bei jedem Halt bleiben dir mindestens 15 Minuten, um dich in Ruhe umzusehen."],
  ["What sort of clothes do I need?","We recommend comfortable clothing, hats, sunglasses, beach towels, swimming costumes if you desire to swim, and a change of clothes.","Welche Kleidung brauche ich?","Empfohlen werden bequeme Kleidung, ein Sonnenhut, eine Sonnenbrille und Wechselkleidung. Nimm zum Schwimmen Badesachen und ein Strandtuch mit."],
  ["Can someone with reduced mobility do this tour?","Yes, as long as the person is able to go up and down the coach and has an assistant, they can join us.","Können Personen mit eingeschränkter Mobilität teilnehmen?","Ja, sofern die Person in den Bus ein- und aussteigen kann und eine Begleitperson dabei ist."],
  ["Are there any toilet stops?","Yes, there are toilets at every stop we make.","Gibt es unterwegs Toilettenpausen?","Ja, an jedem Halt stehen Toiletten zur Verfügung."],
  ["How long are you on the bus?","The excursion is on and off the bus. The most time spent on the bus is 40 minutes.","Wie lange sitzen wir im Bus?","Wir steigen unterwegs mehrmals aus. Die längste Fahrt im Bus dauert 40 Minuten."],
  ["Is swimming allowed?","Yes, you have plenty of time to go to the beach, dive in, and relax by the golden sand and catch a bit of sun.","Darf ich schwimmen?","Ja, du hast Zeit, an den Strand zu gehen, zu schwimmen und in der Sonne zu entspannen."],
  ["Are there any restaurants and bars at La Graciosa?","Yes, there are a few beach bars and restaurants.","Gibt es auf La Graciosa Restaurants und Bars?","Ja, es gibt einige Strandbars und Restaurants."],
  ["Can someone with reduced mobility do this tour ?","Yes as long as the person is able to go up and down the coach and has an assistant they can join us.","Können Personen mit eingeschränkter Mobilität teilnehmen?","Ja, sofern die Person in den Bus ein- und aussteigen kann und eine Begleitperson dabei ist."],
  ["What sort of clothes do I need?","You can go as you please, comfortable clothing and trainers are what we recommend. Hats and sunglasses for the summer season and a jumper for winter time as it can be windy in the morning.","Welche Kleidung brauche ich?","Wir empfehlen bequeme Kleidung und Turnschuhe. Im Sommer sind ein Sonnenhut und eine Sonnenbrille sinnvoll. Im Winter kann es morgens windig sein, nimm daher einen Pullover mit."],
  ["Are Water Activities included?","Yes, Water Activities are included in the price.","Sind die Wassersportaktivitäten im Preis enthalten?","Ja, die Wassersportaktivitäten sind im Preis enthalten."],
  ["Is there any music on board?","Yes, we have Chillout music on board. Sometimes we even get people up dancing.","Gibt es Musik an Bord?","Ja, an Bord läuft entspannte Musik. Manchmal wird auch getanzt."],
  ["Is it allowed to jump off the boat?","Yes, when the boat has docked and water activities are activated, the slides will be opened, and you may also jump into the sea. Alternatively, there’s a ramp from where you can walk into the sea.","Darf ich vom Boot ins Wasser springen?","Ja, sobald das Boot festgemacht hat und die Crew die Wasseraktivitäten freigibt, darfst du ins Meer springen. Dann öffnen auch die Rutschen. Alternativ kannst du über die Rampe ins Wasser gehen."],
  ["What food is included?","We serve a local traditional Paella made with rice and vegetables. Seafood and meat are cooked separately and added on top if customers desire. We also give the option of a simple pasta with tomato sauce.","Welche Speisen sind im Preis enthalten?","Es gibt Paella mit Reis und Gemüse. Fleisch und Meeresfrüchte werden separat zubereitet und auf Wunsch dazugegeben. Alternativ gibt es Nudeln mit Tomatensauce."],
  ["Where and what time will I get picked up?","We have tours that start from Playa Blanca, Puerto del Carmen, and Costa Teguise. We can also pick up in Arrecife, Playa Honda, and Yaiza. Pickup points are in hotels or the nextdoor resort. Pickup starts at 09:30 in every resort. Tell us where you’re staying, and we will send you the exact collection time with GPS indication if your hotel doesn’t have pick up.","Wo und wann werde ich abgeholt?","Die Ausflüge starten in Playa Blanca, Puerto del Carmen und Costa Teguise. Eine Abholung ist auch in Arrecife, Playa Honda und Yaiza möglich. Die Abholung beginnt ab 09:30 Uhr am Hotel oder in der Nähe. Teile uns deine Unterkunft mit, damit wir dir die genaue Uhrzeit und gegebenenfalls die GPS-Daten des Treffpunkts schicken können."],
  ["Do we pick up at private BnBs?","Not exactly. However, we pick up at your nearest bus stop or hotel. Send us your exact location, and we will provide you GPS indications to your nearest walking distance bus stop.","Werde ich auch an einer privaten Ferienunterkunft abgeholt?","Gib uns die genaue Adresse deiner Ferienunterkunft. Wir schicken dir die GPS-Daten der nächstgelegenen Haltestelle oder des Hotels, an dem du abgeholt wirst."],
  ["Where/when and how can I pay the balance?","Customers can pay the balance after collection time, payment can be done using a credit card or cash.","Wo, wann und wie kann ich den Restbetrag bezahlen?","Du kannst den Restbetrag nach der Abholung mit Kreditkarte oder in bar bezahlen."],
  ["How long are we on the coach?","The journey to Puerto del Carmen is approximately 15–20 minutes depending on where you’re staying.","Wie lange fahren wir mit dem Reisebus?","Die Fahrt nach Puerto del Carmen dauert je nach Lage deiner Unterkunft etwa 15 bis 20 Minuten."],
  ["Can I go straight to the harbor?","Yes, you can go straight to the harbor with a booking and ticket.","Kann ich direkt zum Hafen kommen?","Ja, mit deiner Buchungsbestätigung und deinem Ticket kannst du direkt zum Hafen kommen."],
  ["How long are you on the boat?","We are on board for approximately 4 hours.","Wie lange sind wir auf dem Boot?","Wir verbringen etwa vier Stunden an Bord."],
  ["Are there any shades on the boat?","Yes, there are plenty of shades that get opened up and closed.","Gibt es Schattenplätze an Bord?","Ja, an Bord gibt es mehrere Sonnendächer, die geöffnet und geschlossen werden können."],
  ["Are there any toilets on board?","Yes, there are toilets on board this Catamaran.","Gibt es Toiletten an Bord?","Ja, auf dem Katamaran gibt es Toiletten."],
  ["How long are we on the coach?","The journey to the harbour depends on your pick-up point. Check the transfer time for your accommodation before setting off.","Wie lange fahren wir mit dem Reisebus?","Die Fahrzeit zum Hafen hängt vom Abholpunkt ab. Prüfe vor der Abfahrt die Transferzeit für deine Unterkunft."],
  ["Are there any shades on the boat?","Yes, all seats on board are under shade.","Gibt es Schattenplätze an Bord?","Ja, alle Sitzplätze an Bord liegen im Schatten."],
  ["Is there any music on board?","Yes , we have Chilout music on board.","Gibt es Musik an Bord?","Ja, an Bord läuft entspannte Musik."],
  ["Is it allowed to jump off the boat?","No, this is strictly forbidden for your own safety.","Darf ich vom Boot ins Wasser springen?","Nein, aus Sicherheitsgründen ist das Springen vom Boot streng verboten."],
  ["What sort of clothes do i need?","We recommend comfortable clothing , hats, sunglasses, beach towels, swimming costumes if you desire to swim and a change of clothes.","Welche Kleidung brauche ich?","Empfohlen werden bequeme Kleidung, ein Sonnenhut, eine Sonnenbrille und Wechselkleidung. Nimm zum Schwimmen Badesachen und ein Strandtuch mit."],
  ["Can someone with reduced mobility do this tour?","Yes as long as the person is able to go up and down the coach and has an assistant they can join us.","Können Personen mit eingeschränkter Mobilität teilnehmen?","Ja, sofern die Person in den Bus ein- und aussteigen kann und eine Begleitperson dabei ist."],
  ["Where and what time will I get picked up?","We have tours that start from Playa Blanca, Puerto del Carmen, and Costa Teguise. We can also pick up in Arrecife, Playa Honda, and Yaiza. Pickup points are in hotels or the nextdoor resort. Pickup starts at 16:30 in every resort. Tell us where you’re staying, and we will send you the exact collection time with GPS indication if your hotel doesn’t have pickup.","Wo und wann werde ich abgeholt?","Die Ausflüge starten in Playa Blanca, Puerto del Carmen und Costa Teguise. Eine Abholung ist auch in Arrecife, Playa Honda und Yaiza möglich. Die Abholung beginnt ab 16:30 Uhr am Hotel oder in der Nähe. Teile uns deine Unterkunft mit, damit wir dir die genaue Uhrzeit und gegebenenfalls die GPS-Daten des Treffpunkts schicken können."],
  ["How far are the pickup points?","Meeting Points tend to be within 5 to 10 minutes of walking distance if not across the road.","Wie weit ist es bis zum Abholpunkt?","Viele Abholpunkte liegen direkt auf der anderen Straßenseite oder sind in fünf bis zehn Minuten zu Fuß erreichbar."],
  ["Do we pick up at private BnBs?","Not exactly, however, we pick up at your nearest bus stop or hotel. Send us your exact location, and we will provide you GPS indications to your nearest walking distance bus stop.","Werde ich auch an einer privaten Ferienunterkunft abgeholt?","Gib uns die genaue Adresse deiner Ferienunterkunft. Wir schicken dir die GPS-Daten der nächstgelegenen Haltestelle oder des Hotels, an dem du abgeholt wirst."],
  ["Where/when and how can I pay the balance?","Customers can pay at collection time to our guides. Payment can be done using a credit card or cash.","Wo, wann und wie kann ich den Restbetrag bezahlen?","Du kannst bei der Abholung in bar oder mit Kreditkarte bei der Reiseleitung bezahlen."],
  ["Do we pick up at private BnB’s?","Not exactly, however we do pick at your nearest bus stop or hotel, send us your exact location and we will provide you GPS indications to your nearest walking distance bus stop.","Werde ich auch an einer privaten Ferienunterkunft abgeholt?","Gib uns die genaue Adresse deiner Ferienunterkunft. Wir schicken dir die GPS-Daten der nächstgelegenen Haltestelle oder des Hotels, an dem du abgeholt wirst."],
  ["Do we pick up at private BnB’s?","Not exactly. However, we pick up at your nearest bus stop or hotel. Send us your exact location, and we will provide you GPS indications to your nearest walking distance bus stop.","Werde ich auch an einer privaten Ferienunterkunft abgeholt?","Gib uns die genaue Adresse deiner Ferienunterkunft. Wir schicken dir die GPS-Daten der nächstgelegenen Haltestelle oder des Hotels, an dem du abgeholt wirst."],
  ["Do we stop at the vineyards?","No, there is no stop at the vineyards.","Halten wir an den Weinbergen?","Nein, bei dieser Tour ist kein Halt an den Weinbergen vorgesehen."],
  ["Do I have free time?","Yes, we have a couple of coffee breaks and stops in picturesque spots.","Habe ich Zeit zur freien Verfügung?","Ja, wir legen Kaffeepausen ein und halten an Aussichtspunkten."],
  ["How far are the pick-up points?","Meeting Points tend to be within 5 to 10 minutes of walking distance if not across the road.","Wie weit ist es bis zum Abholpunkt?","Viele Abholpunkte liegen direkt auf der anderen Straßenseite oder sind in fünf bis zehn Minuten zu Fuß erreichbar."]
];
const key = (question,answer) => JSON.stringify([question,answer].map(s=>s.replace(/\s+/g,' ').trim()));
const faq = new Map(responses.map(([q,a,question,answer]) => [key(q,a),[question,answer]]));
export function germanTripDetails(field, kind) {
  if (field.de?.length || !Array.isArray(field.en)) return field;
  const de = field.en.map(row => {
    if (!Array.isArray(row) || row.length !== 2 || row.some(value=>typeof value!=='string')) return row;
    if (kind==='info') return row.map(value=>info.get(value) ?? value);
    return faq.get(key(...row)) ?? row;
  });
  return {...field,de};
}
