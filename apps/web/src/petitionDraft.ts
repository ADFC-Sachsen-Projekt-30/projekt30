import type { PetitionReason } from "./store";
import type { LatLng } from "./types";

export interface PetitionDraftInput {
  street: string;
  coordinate: LatLng;
  reasons: PetitionReason[];
  schoolName: string;
  facilityName: string;
  schoolWayInPlan: boolean;
  hasUnnamedPlayground: boolean;
}

export interface PetitionDraft {
  subject: string;
  body: string;
}

export function createPetitionDraft(input: PetitionDraftInput): PetitionDraft {
  const street = input.street.trim();
  const coordinate = `${input.coordinate.lat.toFixed(6)}, ${input.coordinate.lng.toFixed(6)}`;
  const { schoolName, facilityName } = input;
  const reasonTexts: Partial<Record<PetitionReason, string>> = {
    pedestrian_crossing: `Der Fußgängerüberweg auf der ${street} wird von Menschen genutzt, die die Straße queren. Bitte prüfen Sie, ob im Bereich des Fußgängerüberwegs Tempo 30 angeordnet werden kann.`,
    kindergarten: `Der Kindergarten ${facilityName} befindet sich an oder nahe der ${street}. Durch Bring- und Abholverkehr sowie Fußwege und Querungen entstehen dort regelmäßig Begegnungen zwischen Kindern, Begleitpersonen und dem Kraftfahrzeugverkehr. Bitte prüfen Sie, ob Tempo 30 im unmittelbaren Bereich der Einrichtung angeordnet werden kann.`,
    daycare: `Die Kindertagesstätte ${facilityName} befindet sich an oder nahe der ${street}. Durch Bring- und Abholverkehr sowie Fußwege und Querungen entstehen dort regelmäßig Begegnungen zwischen Kindern, Begleitpersonen und dem Kraftfahrzeugverkehr. Bitte prüfen Sie, ob Tempo 30 im unmittelbaren Bereich der Einrichtung angeordnet werden kann.`,
    playground: input.hasUnnamedPlayground
      ? `Am betreffenden Ort befindet sich ein Spielplatz direkt im Bereich der ${street}. Kinder und Begleitpersonen queren die Straße oder bewegen sich in ihrem unmittelbaren Umfeld. Bitte prüfen Sie, ob Tempo 30 hier zur Verbesserung der Verkehrssicherheit angeordnet werden kann.`
      : `Der Spielplatz ${facilityName} liegt im Bereich der ${street}. Kinder und Begleitpersonen queren die Straße oder bewegen sich in ihrem unmittelbaren Umfeld. Bitte prüfen Sie, ob Tempo 30 hier zur Verbesserung der Verkehrssicherheit angeordnet werden kann.`,
    school_way: input.schoolWayInPlan
      ? `Die ${street} ist Teil eines stark genutzten Schulwegs zur Schule ${schoolName}. Zu den üblichen Schulwegzeiten nutzen zahlreiche Kinder den Straßenabschnitt zu Fuß oder mit dem Fahrrad; sie queren die Straße beziehungsweise bewegen sich entlang der Fahrbahn. Die Straße ist im Schulwegeplan der Schule aufgeführt. Ich bitte um Prüfung, ob Tempo 30 auf dem betreffenden Abschnitt angeordnet werden kann.`
      : `Die ${street} ist Teil eines stark genutzten Schulwegs zur Schule ${schoolName}. Zu den üblichen Schulwegzeiten nutzen zahlreiche Kinder den Straßenabschnitt zu Fuß oder mit dem Fahrrad; sie queren die Straße beziehungsweise bewegen sich entlang der Fahrbahn. [PERSÖNLICHE BEGRÜNDUNG HIER EINFÜGEN] Ich bitte um Prüfung, ob Tempo 30 auf dem betreffenden Abschnitt angeordnet werden kann.`,
    general_school: `Im unmittelbaren Bereich der ${schoolName} bewegen sich regelmäßig Schülerinnen und Schüler zu Fuß und mit dem Fahrrad. Dabei kommt es zu Querungen der ${street} und zu Begegnungen mit dem Kraftfahrzeugverkehr. Ich bitte darum, eine Geschwindigkeitsbeschränkung auf Tempo 30 zum Schutz der Schulkinder zu prüfen.`,
    special_school: `Die ${schoolName} befindet sich an oder nahe der ${street}. Schülerinnen und Schüler mit unterschiedlichen Unterstützungs- und Mobilitätsbedarfen bewegen sich dort zu Fuß oder mit dem Fahrrad und queren gegebenenfalls die Fahrbahn. Bitte prüfen Sie, ob im unmittelbaren Bereich der Schule Tempo 30 angeordnet werden kann.`,
    nursing_home: `Das ${facilityName} befindet sich an oder nahe der ${street}. Bewohnerinnen und Bewohner sowie Besuchende nutzen den Straßenraum und queren die Fahrbahn; manche sind dabei auf mehr Zeit angewiesen. Bitte prüfen Sie, ob Tempo 30 im unmittelbaren Bereich der Einrichtung angeordnet werden kann.`,
    disability_facility: `Die ${facilityName} liegt im Bereich der ${street}. Menschen mit unterschiedlichen Mobilitäts- und Orientierungsbedarfen nutzen dort den Straßenraum. Ich bitte Sie zu prüfen, ob Tempo 30 im unmittelbaren Bereich der Einrichtung die Verkehrssicherheit verbessern kann.`,
    hospital: `Das ${facilityName} liegt im unmittelbaren Bereich der ${street}. Dort bewegen sich regelmäßig Patientinnen und Patienten, Besuchende sowie Beschäftigte; einzelne Personen können beim Queren oder entlang der Straße besonders schutzbedürftig sein. Ich bitte um Prüfung, ob im Bereich der Einrichtung Tempo 30 angeordnet werden kann.`,
    gap_closure: `Auf der ${street} liegen zwei Tempo-30-Abschnitte, zwischen denen sich eine kurze Lücke befindet. Der Abstand zwischen den beiden Abschnitten beträgt nach meiner Kenntnis weniger als 500 m. Ich bitte darum zu prüfen, ob die Lücke nach den geltenden Voraussetzungen geschlossen und eine zusammenhängende Tempo-30-Strecke angeordnet werden kann.`,
    section_extension: `An der betreffenden Stelle ist bereits lokal Tempo 30 angeordnet. Allerdings umfasst der Bereich nicht die 150 m zu beiden Seiten der Stelle. Ich bitte um Prüfung, ob der Tempo-30-Abschnitt verlängert werden kann.`,
  };
  const reasons = input.reasons
    .map((reason) => reasonTexts[reason])
    .filter((reason): reason is string => Boolean(reason));
  const mapLink = `https://www.openstreetmap.org/?mlat=${input.coordinate.lat}&mlon=${input.coordinate.lng}#map=18/${input.coordinate.lat}/${input.coordinate.lng}`;

  return {
    subject: `Bitte um Prüfung von Tempo 30 in der ${street} bei ${coordinate}`,
    body: `Sehr geehrte Damen und Herren,

ich bitte Sie, prüfen zu lassen, ob auf der ${street} im Bereich der Koordinate ${coordinate} Tempo 30 angeordnet werden kann. Dies sollte meiner Meinung nach aus folgendem Grund geschehen:

${reasons.join("\n\n")}

Standort auf OpenStreetMap: ${mapLink}

Ich bitte um Prüfung der örtlichen Verhältnisse und der einschlägigen straßenverkehrsrechtlichen Voraussetzungen sowie um eine schriftliche Mitteilung des Ergebnisses. Bitte bestätigen Sie mir den Eingang dieses Antrags.

Sollten Sie nicht zuständig sein, bitte ich um kurze Mitteilung und Weiterleitung meines Schreibens an die zuständige Stelle.

Mit freundlichen Grüßen,`,
  };
}
