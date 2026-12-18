// Reina-Valera 1909 (dominio público), ortografía modernizada (a, fue, é → e).
// Etiquetas: el selector elige según fiesta, clima, estación y hora.
// Nota: antes de publicar, coteja cada texto con una edición confiable de la RVR 1909.

export type VerseTag =
  | "navidad" | "anio" | "valentin" | "patrias" | "muertos"
  | "rain" | "snow" | "cold" | "sun" | "cloud"
  | "autumn" | "winter" | "spring" | "summer"
  | "morning" | "night" | "vestir" | "general";

export interface VerseEntry { ref: string; text: string; tags: VerseTag[] }

export const RVR1909: VerseEntry[] = [
  { ref: "Proverbios 31:25", text: "Fortaleza y honor son su vestidura; y en el día postrero reirá.", tags: ["vestir", "general"] },
  { ref: "Colosenses 3:12", text: "Vestíos pues, como escogidos de Dios, santos y amados, de entrañas de misericordia, de benignidad, de humildad, de mansedumbre, de tolerancia.", tags: ["vestir", "general"] },
  { ref: "Mateo 6:28-29", text: "Reparad los lirios del campo, cómo crecen; no trabajan ni hilan; mas os digo, que ni aun Salomón con toda su gloria fue vestido así como uno de ellos.", tags: ["vestir", "spring", "general"] },
  { ref: "Proverbios 31:21", text: "No tendrá temor de la nieve por su familia, porque toda su familia está vestida de ropas dobles.", tags: ["cold", "snow", "winter"] },
  { ref: "Salmos 147:16", text: "Él da la nieve como lana, derrama la escarcha como ceniza.", tags: ["snow", "cold", "winter"] },
  { ref: "Oseas 6:3", text: "Y conoceremos, y proseguiremos en conocer a Jehová: como el alba está aparejada su salida, y vendrá a nosotros como la lluvia, como la lluvia tardía y temprana a la tierra.", tags: ["rain"] },
  { ref: "Salmos 65:11", text: "Tú coronas el año de tus bienes; y tus nubes destilan grosura.", tags: ["rain", "cloud", "autumn"] },
  { ref: "Eclesiastés 3:1", text: "Para todas las cosas hay sazón, y todo lo que se quiere debajo del cielo, tiene su tiempo.", tags: ["autumn", "general"] },
  { ref: "Génesis 8:22", text: "Todavía serán todos los tiempos de la tierra; la sementera y la siega, y el frío y calor, verano e invierno, y día y noche, no cesarán.", tags: ["autumn", "winter", "summer"] },
  { ref: "Isaías 40:8", text: "Sécase la hierba, cáese la flor: mas la palabra del Dios nuestro permanece para siempre.", tags: ["autumn", "spring"] },
  { ref: "Salmos 118:24", text: "Este es el día que hizo Jehová; nos gozaremos y alegraremos en él.", tags: ["sun", "summer", "morning"] },
  { ref: "Salmos 5:3", text: "Oh Jehová, de mañana oirás mi voz; de mañana me presentaré a ti, y esperaré.", tags: ["morning"] },
  { ref: "Salmos 4:8", text: "En paz me acostaré, y asimismo dormiré; porque tú, Jehová, solo me harás estar confiada.", tags: ["night"] },
  { ref: "Salmos 23:1", text: "Jehová es mi pastor; nada me faltará.", tags: ["general", "cloud"] },
  { ref: "Salmos 46:1", text: "Dios es nuestro amparo y fortaleza, nuestro pronto auxilio en las tribulaciones.", tags: ["cloud", "rain", "general"] },
  { ref: "Juan 14:27", text: "La paz os dejo, mi paz os doy: no como el mundo la da, yo os la doy. No se turbe vuestro corazón, ni tenga miedo.", tags: ["general", "night"] },
  { ref: "Filipenses 4:13", text: "Todo lo puedo en Cristo que me fortalece.", tags: ["general", "morning"] },
  { ref: "Lucas 2:11", text: "Que os ha nacido hoy, en la ciudad de David, un Salvador, que es CRISTO el Señor.", tags: ["navidad"] },
  { ref: "Lucas 2:14", text: "Gloria en las alturas a Dios, y en la tierra paz, buena voluntad para con los hombres.", tags: ["navidad"] },
  { ref: "Isaías 9:6", text: "Porque un niño nos es nacido, hijo nos es dado; y el principado sobre su hombro: y llamaráse su nombre Admirable, Consejero, Dios fuerte, Padre eterno, Príncipe de paz.", tags: ["navidad"] },
  { ref: "Salmos 90:12", text: "Enséñanos de tal modo a contar nuestros días, que traigamos al corazón sabiduría.", tags: ["anio"] },
  { ref: "Isaías 43:19", text: "He aquí que yo hago cosa nueva: presto saldrá a luz: ¿no la sabréis?", tags: ["anio", "spring"] },
  { ref: "1 Juan 4:19", text: "Nosotros le amamos a él, porque él nos amó primero.", tags: ["valentin"] },
  { ref: "1 Corintios 13:4", text: "La caridad es sufrida, es benigna; la caridad no tiene envidia, la caridad no hace sinrazón, no se ensancha.", tags: ["valentin"] },
  { ref: "Gálatas 5:1", text: "Estad, pues, firmes en la libertad con que Cristo nos hizo libres.", tags: ["patrias"] },
  { ref: "Juan 11:25", text: "Dícele Jesús: Yo soy la resurrección y la vida: el que cree en mí, aunque esté muerto, vivirá.", tags: ["muertos"] },
];
