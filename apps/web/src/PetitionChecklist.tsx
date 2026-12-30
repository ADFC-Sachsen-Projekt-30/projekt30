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
import { IconX } from "@tabler/icons-react";
import { useStore } from "./store";

export function PetitionChecklist() {
  const {
    queryCoord,
    mainStreetsAtCoord,
    streetQueryStatus,
    selectedStreet,
    setSelectedStreet,
    petitionReason,
    setPetitionReason,
    selectedSchool,
    petitionChecklist,
    setPetitionChecklist,
    adminUnit,
    setSelectedSchool,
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
        <Radio.Group
          label="Grund für Tempo 30"
          value={petitionReason ?? ""}
          onChange={(reason) =>
            setPetitionReason(reason as "school" | "school_way")
          }
        >
          <Stack gap={4} mt="xs">
            <Radio value="school" label="Schule" />
            <Radio value="school_way" label="viel frequentierter Schulweg" />
          </Stack>
        </Radio.Group>
      )}

      {petitionChecklist.isTempo50 && petitionReason && (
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

          {selectedSchool && (
            <Stack gap="xs">
              {petitionReason === "school" && (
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
