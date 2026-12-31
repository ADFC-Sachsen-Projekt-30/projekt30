import {
  ActionIcon,
  Checkbox,
  Group,
  Radio,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconCheck, IconEdit, IconX } from "@tabler/icons-react";
import { useState } from "react";
import { useStore, type PetitionReason } from "./store";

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
};

export function PetitionChecklist() {
  const [editingReasons, setEditingReasons] = useState(false);
  const {
    queryCoord,
    mainStreetsAtCoord,
    streetQueryStatus,
    selectedStreet,
    setSelectedStreet,
    petitionReasons,
    setPetitionReasons,
    selectedSchool,
    petitionChecklist,
    setPetitionChecklist,
    adminUnit,
    setSelectedSchool,
    nearbyFacilities,
    selectedFacility,
    setSelectedFacility,
  } = useStore();

  if (!queryCoord) {
    return (
      <Stack gap="xs">
        <Title order={3}>Betroffene Straße wählen</Title>
        <Text>Klicke auf die Karte oder nutze deinen Standort.</Text>
      </Stack>
    );
  }

  return (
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
              {(Object.entries(reasonLabels) as [PetitionReason, string][]).map(
                ([reason, label]) => (
                  <Checkbox
                    key={reason}
                    size="sm"
                    label={label}
                    checked={petitionReasons.includes(reason)}
                    onChange={(event) => {
                      const checked = event.currentTarget.checked;
                      setPetitionReasons(
                        checked
                          ? [...petitionReasons, reason]
                          : petitionReasons.filter((item) => item !== reason),
                      );
                    }}
                  />
                ),
              )}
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

      {petitionChecklist.isTempo50 &&
        (petitionReasons.includes("general_school") ||
          petitionReasons.includes("special_school")) && (
          <>
            {selectedSchool ? (
              <Group justify="space-between">
                <Title order={4}>Schule: {selectedSchool.name}</Title>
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
                Wähle auf der Karte die passende Schule aus.
              </Text>
            )}

            {selectedSchool && petitionReasons.includes("general_school") && (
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
          </>
        )}

      {petitionChecklist.isTempo50 &&
        petitionReasons.some((reason) =>
          [
            "pedestrian_crossing",
            "kindergarten",
            "daycare",
            "playground",
            "nursing_home",
            "disability_facility",
            "hospital",
          ].includes(reason),
        ) && (
          <>
            {selectedFacility ? (
              <Group justify="space-between">
                <Title order={4}>Einrichtung: {selectedFacility.name}</Title>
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
                {nearbyFacilities.length > 0
                  ? "Wähle auf der Karte die passende Einrichtung aus."
                  : "Keine passende Einrichtung in der Nähe gefunden."}
              </Text>
            )}
          </>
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
    </Stack>
  );
}
