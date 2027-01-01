import {
  ActionIcon,
  Anchor,
  Button,
  Checkbox,
  Group,
  Radio,
  Stack,
  Tabs,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@mantine/core";
import { IconCheck, IconEdit, IconX } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { useStore, type PetitionReason } from "./store";
import { createPetitionDraft, type PetitionDraft } from "./petitionDraft";

const reasonLabels: Record<PetitionReason, string> = {
  pedestrian_crossing: "Fußgängerüberweg",
  kindergarten: "Kindergarten",
  daycare: "Kindertagesstätte",
  playground: "Spielplatz",
  school_way: "hochfrequentierter Schulweg",
  general_school: "allgemeinbildende Schule",
  special_school: "Förderschule",
  nursing_home: "Alten- oder Pflegeheim",
  disability_facility: "Einrichtung für Menschen mit Behinderungen",
  hospital: "Krankenhaus",
  gap_closure: "Lückenschluss bis 500 m zwischen Tempo-30-Bereichen",
  section_extension: "Erweiterung eines Tempo-30-Abschnitts",
};

const schoolReasons: PetitionReason[] = [
  "school_way",
  "general_school",
  "special_school",
];

const namedFacilityReasons: PetitionReason[] = [
  "kindergarten",
  "daycare",
  "playground",
  "nursing_home",
  "disability_facility",
  "hospital",
];

export function PetitionChecklist({
  onDraftGenerated,
}: {
  onDraftGenerated: () => void;
}) {
  const [editingReasons, setEditingReasons] = useState(false);
  const [activeTab, setActiveTab] = useState<string | null>("details");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [emailReady, setEmailReady] = useState(false);
  const [generatedDraft, setGeneratedDraft] = useState<PetitionDraft | null>(
    null,
  );
  const [copyError, setCopyError] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const {
    queryCoord,
    mainStreetsAtCoord,
    streetQueryStatus,
    selectedStreet,
    setSelectedStreet,
    petitionReasons,
    setPetitionReasons,
    schoolName,
    setSchoolName,
    selectedSchool,
    petitionChecklist,
    setPetitionChecklist,
    adminUnit,
    setSelectedSchool,
    nearbyFacilities,
    facilityName,
    setFacilityName,
    selectedFacility,
    setSelectedFacility,
  } = useStore();

  useEffect(() => {
    setRecipientEmail(adminUnit?.email ?? "");
  }, [adminUnit?.email]);

  useEffect(() => {
    setGeneratedDraft(null);
    setCopyError("");
    setCopyMessage("");
    setEmailReady(false);
    setActiveTab("details");
  }, [
    queryCoord,
    selectedStreet,
    petitionReasons,
    schoolName,
    selectedSchool,
    facilityName,
    selectedFacility,
    petitionChecklist,
    recipientEmail,
  ]);

  if (!queryCoord) {
    return (
      <Stack gap="xs">
        <Title order={3}>Betroffene Straße wählen</Title>
        <Text>Klicke auf die Karte oder nutze deinen Standort.</Text>
      </Stack>
    );
  }

  const schoolSelected = petitionReasons.some((reason) =>
    schoolReasons.includes(reason),
  );
  const facilitySelected = petitionReasons.some((reason) =>
    namedFacilityReasons.includes(reason),
  );
  const needsFacilityName = petitionReasons.some(
    (reason) =>
      namedFacilityReasons.includes(reason) &&
      !(reason === "playground" && petitionChecklist.hasUnnamedPlayground),
  );
  const effectiveSchoolName = schoolName.trim() || selectedSchool?.name || "";
  const effectiveFacilityName =
    facilityName.trim() || selectedFacility?.name || "";
  const requiresSchoolName = schoolSelected;
  const requiresFacilityName =
    needsFacilityName &&
    petitionReasons.some((reason) => namedFacilityReasons.includes(reason));
  const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail.trim());
  const canGenerate =
    petitionChecklist.isTempo50 &&
    selectedStreet.trim().length > 0 &&
    petitionReasons.length > 0 &&
    (!requiresSchoolName || effectiveSchoolName.length > 0) &&
    (!requiresFacilityName || effectiveFacilityName.length > 0) &&
    emailIsValid;

  const resetDraftStatus = () => {
    setGeneratedDraft(null);
    setEmailReady(false);
    setCopyMessage("");
    setCopyError("");
    setActiveTab("details");
  };

  const copyText = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyError("");
      if (label === "Der Nachrichtentext") {
        setEmailReady(true);
        setCopyMessage(
          "Der Nachrichtentext wurde kopiert. Öffne die E-Mail und füge ihn in das Nachrichtenfeld ein.",
        );
      } else {
        setCopyMessage(`${label} wurde kopiert.`);
      }
      return true;
    } catch (error) {
      console.error("Kopieren fehlgeschlagen", error);
      setCopyMessage("");
      setCopyError(
        `${label} konnte nicht kopiert werden. Bitte kopiere den Text manuell.`,
      );
      return false;
    }
  };

  const generateDraft = async () => {
    if (!queryCoord || !canGenerate) return;

    setIsGenerating(true);
    setCopyError("");
    setCopyMessage("");
    setEmailReady(false);

    const draft = createPetitionDraft({
      street: selectedStreet,
      coordinate: queryCoord,
      reasons: petitionReasons,
      schoolName: effectiveSchoolName,
      facilityName: effectiveFacilityName,
      schoolWayInPlan: petitionChecklist.schoolWayInPlan,
      hasUnnamedPlayground: petitionChecklist.hasUnnamedPlayground,
    });

    let copied = false;
    try {
      await navigator.clipboard.writeText(draft.body);
      copied = true;
      setEmailReady(true);
      setCopyMessage(
        "Der Nachrichtentext wurde in die Zwischenablage kopiert. Öffne die E-Mail und füge ihn dort in das Nachrichtenfeld ein.",
      );
    } catch (error) {
      console.error("Kopieren des Anschreibens fehlgeschlagen", error);
      setCopyError(
        "Der Nachrichtentext konnte nicht in die Zwischenablage kopiert werden. Nutze „Text kopieren“ oder kopiere ihn manuell.",
      );
    } finally {
      setIsGenerating(false);
    }

    setGeneratedDraft(draft);
    setActiveTab("email");
    onDraftGenerated();

    if (copied) {
      window.alert(
        "Der Nachrichtentext wurde in die Zwischenablage kopiert. Füge ihn nach dem Öffnen des E-Mail-Programms in das Nachrichtenfeld ein.",
      );
      window.location.href = `mailto:${encodeURIComponent(recipientEmail.trim())}?subject=${encodeURIComponent(draft.subject)}`;
    }
  };

  return (
    <Stack gap="sm">
      <Tabs value={activeTab} onChange={setActiveTab} keepMounted={false}>
        <Tabs.List grow>
          <Tabs.Tab value="details">Angaben</Tabs.Tab>
          <Tabs.Tab value="email" disabled={!generatedDraft}>
            Anschreiben
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel
          value="details"
          pt="sm"
          style={{
            maxHeight: "calc(100dvh - 230px)",
            overflowY: "auto",
            paddingBottom: "1rem",
          }}
        >
          <Stack gap="sm">
            <Title order={3}>Betroffene Straße wählen</Title>
            <Checkbox
              label="Ist an dieser Straße noch Tempo 50?"
              checked={petitionChecklist.isTempo50}
              onChange={(event) =>
                setPetitionChecklist({
                  ...petitionChecklist,
                  isTempo50: event.currentTarget.checked,
                })
              }
            />

            {streetQueryStatus === "loading" && (
              <Text fs="italic">Straßenname wird ermittelt ...</Text>
            )}
            {streetQueryStatus === "error" && (
              <Text c="red">Straßenname konnte nicht ermittelt werden.</Text>
            )}
            {streetQueryStatus === "success" &&
              (mainStreetsAtCoord?.length ?? 0) > 1 && (
                <Radio.Group
                  label="Mehrere Straßen gefunden"
                  value={selectedStreet}
                  onChange={setSelectedStreet}
                >
                  <Stack gap={4} mt="xs">
                    {mainStreetsAtCoord?.map((street) => (
                      <Radio
                        key={street.name}
                        value={street.name}
                        label={street.name}
                      />
                    ))}
                  </Stack>
                </Radio.Group>
              )}

            <TextInput
              label="Straßenname"
              placeholder="Straßenname eingeben"
              value={selectedStreet}
              onChange={(event) => setSelectedStreet(event.currentTarget.value)}
            />

            {petitionChecklist.isTempo50 && selectedStreet && (
              <>
                <Text fw={500}>Gründe für Tempo 30</Text>
                {petitionReasons.length > 0 && !editingReasons ? (
                  <Group gap="xs" wrap="nowrap">
                    <Text
                      size="sm"
                      style={{
                        flex: 1,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {petitionReasons
                        .map((reason) => reasonLabels[reason])
                        .join(", ")}
                    </Text>
                    <ActionIcon
                      variant="subtle"
                      color="gray"
                      onClick={() => setEditingReasons(true)}
                      aria-label="Grundauswahl bearbeiten"
                    >
                      <IconEdit size={16} />
                    </ActionIcon>
                  </Group>
                ) : (
                  <Stack gap={4}>
                    {(
                      Object.entries(reasonLabels) as [PetitionReason, string][]
                    ).map(([reason, label]) => (
                      <Checkbox
                        key={reason}
                        size="sm"
                        label={label}
                        checked={petitionReasons.includes(reason)}
                        onChange={(event) => {
                          resetDraftStatus();
                          const checked = event.currentTarget.checked;
                          setPetitionReasons(
                            checked
                              ? [...petitionReasons, reason]
                              : petitionReasons.filter(
                                  (item) => item !== reason,
                                ),
                          );
                        }}
                      />
                    ))}
                    {petitionReasons.length > 0 && (
                      <Group justify="flex-end">
                        <ActionIcon
                          variant="light"
                          color="blue"
                          onClick={() => setEditingReasons(false)}
                          aria-label="Auswahl übernehmen"
                        >
                          <IconCheck size={16} />
                        </ActionIcon>
                      </Group>
                    )}
                  </Stack>
                )}
              </>
            )}

            {petitionChecklist.isTempo50 && schoolSelected && (
              <Stack gap="xs">
                {selectedSchool ? (
                  <Group justify="space-between">
                    <Title order={4}>
                      Kartenauswahl: {selectedSchool.name}
                    </Title>
                    <ActionIcon
                      variant="subtle"
                      color="gray"
                      onClick={() => setSelectedSchool(null)}
                      aria-label="Schulauswahl zurücksetzen"
                    >
                      <IconX size={20} />
                    </ActionIcon>
                  </Group>
                ) : (
                  <Text fs="italic">
                    Optional: Wähle auf der Karte eine passende Schule aus.
                  </Text>
                )}
                <TextInput
                  label="Name der Schule"
                  placeholder="Schulname eingeben oder Kartenauswahl übernehmen"
                  value={schoolName || selectedSchool?.name || ""}
                  onChange={(event) => setSchoolName(event.currentTarget.value)}
                />
                {petitionReasons.includes("school_way") && (
                  <Checkbox
                    label="Ist die Straße im Schulwegeplan der Schule aufgeführt?"
                    checked={petitionChecklist.schoolWayInPlan}
                    onChange={(event) =>
                      setPetitionChecklist({
                        ...petitionChecklist,
                        schoolWayInPlan: event.currentTarget.checked,
                      })
                    }
                  />
                )}
                {selectedSchool &&
                  petitionReasons.includes("general_school") && (
                    <Checkbox
                      label="Hat die Schule einen Haupt- oder Nebenausgang zur Straße?"
                      checked={petitionChecklist.hasExitToStreet}
                      onChange={(event) =>
                        setPetitionChecklist({
                          ...petitionChecklist,
                          hasExitToStreet: event.currentTarget.checked,
                        })
                      }
                    />
                  )}
              </Stack>
            )}

            {petitionChecklist.isTempo50 &&
              petitionReasons.includes("playground") && (
                <Checkbox
                  label="Hier befindet sich ein Spielplatz, der keinen Namen trägt."
                  checked={petitionChecklist.hasUnnamedPlayground}
                  onChange={(event) =>
                    setPetitionChecklist({
                      ...petitionChecklist,
                      hasUnnamedPlayground: event.currentTarget.checked,
                    })
                  }
                />
              )}

            {petitionChecklist.isTempo50 &&
              facilitySelected &&
              needsFacilityName && (
                <Stack gap="xs">
                  {selectedFacility ? (
                    <Group justify="space-between">
                      <Title order={4}>
                        Kartenauswahl: {selectedFacility.name}
                      </Title>
                      <ActionIcon
                        variant="subtle"
                        color="gray"
                        onClick={() => setSelectedFacility(null)}
                        aria-label="Einrichtungsauswahl zurücksetzen"
                      >
                        <IconX size={20} />
                      </ActionIcon>
                    </Group>
                  ) : (
                    <Text fs="italic">
                      Optional: Wähle auf der Karte eine passende Einrichtung
                      aus.
                    </Text>
                  )}
                  <TextInput
                    label="Name der Einrichtung"
                    placeholder="Namen eingeben oder Kartenauswahl übernehmen"
                    value={facilityName || selectedFacility?.name || ""}
                    onChange={(event) =>
                      setFacilityName(event.currentTarget.value)
                    }
                  />
                  {nearbyFacilities.length === 0 && (
                    <Text size="sm" c="dimmed">
                      Keine passende Einrichtung in der Nähe gefunden.
                    </Text>
                  )}
                </Stack>
              )}

            {adminUnit ? (
              <Text>
                Gemeinde/Stadt: {adminUnit.name}, {adminUnit.email}
              </Text>
            ) : (
              streetQueryStatus === "success" && (
                <Text>Keine zuständige Gemeinde oder Stadt gefunden.</Text>
              )
            )}

            <TextInput
              label="Ziel-E-Mail-Adresse"
              type="email"
              placeholder="E-Mail-Adresse der Gemeinde oder Behörde"
              value={recipientEmail}
              onChange={(event) => setRecipientEmail(event.currentTarget.value)}
            />

            {petitionChecklist.isTempo50 && (
              <Button
                onClick={generateDraft}
                disabled={!canGenerate || isGenerating}
                loading={isGenerating}
              >
                Anschreiben erstellen
              </Button>
            )}
          </Stack>
        </Tabs.Panel>
        <Tabs.Panel
          value="email"
          pt="sm"
          style={{
            maxHeight: "calc(100dvh - 230px)",
            overflowY: "auto",
            paddingBottom: "1rem",
          }}
        >
          {generatedDraft && (
            <Stack gap="xs">
              <Group justify="space-between">
                <Title order={3}>Anschreiben</Title>
                <Button variant="subtle" size="xs" onClick={resetDraftStatus}>
                  Angaben bearbeiten
                </Button>
              </Group>
              <Group align="flex-end" wrap="nowrap">
                <TextInput
                  label="Betreff"
                  value={generatedDraft.subject}
                  readOnly
                  style={{ flex: 1 }}
                />
                <Button
                  variant="light"
                  onClick={() =>
                    copyText("Der Betreff", generatedDraft.subject)
                  }
                >
                  Betreff kopieren
                </Button>
              </Group>
              <Group align="flex-end" wrap="nowrap">
                <TextInput
                  label="Ziel-E-Mail-Adresse"
                  value={recipientEmail}
                  readOnly
                  style={{ flex: 1 }}
                />
                <Button
                  variant="light"
                  onClick={() => copyText("Die Zieladresse", recipientEmail)}
                >
                  Adresse kopieren
                </Button>
              </Group>
              <Textarea
                label="Text"
                value={generatedDraft.body}
                readOnly
                rows={10}
                styles={{
                  input: {
                    maxHeight: "35dvh",
                    overflowY: "auto",
                  },
                }}
              />
              <Group
                justify="space-between"
                wrap="nowrap"
                style={{
                  position: "sticky",
                  bottom: 0,
                  zIndex: 1,
                  padding: "0.75rem 0",
                  backgroundColor: "var(--mantine-color-body)",
                }}
              >
                <Button
                  variant="light"
                  onClick={() =>
                    copyText("Der Nachrichtentext", generatedDraft.body)
                  }
                >
                  Text kopieren
                </Button>
                <Button
                  component="a"
                  href={`mailto:${encodeURIComponent(recipientEmail.trim())}?subject=${encodeURIComponent(generatedDraft.subject)}`}
                  disabled={!emailReady}
                >
                  E-Mail öffnen
                </Button>
              </Group>
              {copyMessage && <Text c="green">{copyMessage}</Text>}
              {copyError && <Text c="red">{copyError}</Text>}
              <Anchor
                href={`https://www.openstreetmap.org/?mlat=${queryCoord.lat}&mlon=${queryCoord.lng}#map=18/${queryCoord.lat}/${queryCoord.lng}`}
                target="_blank"
                rel="noreferrer"
              >
                Standort auf OpenStreetMap ansehen
              </Anchor>
            </Stack>
          )}
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}
