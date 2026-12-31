import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import {
  runAdminUnitQuery,
  runMainStreetQuery,
  runFacilityQuery,
} from "./queries";
import { schoolsIndex, type SchoolPoint } from "./school-index";
import type {
  LatLng,
  LatLngBounds,
  NamedObjectWithPosition,
  QueryResult,
} from "./types";
import { adminUnits } from "./data/adminUnits";

// helper types
interface PetitionChecklist {
  hasExitToStreet: boolean; // "hat schule ausgang zur strasse"
  isTempo50: boolean; // "ist strasse noch tempo 50"
  schoolWayInPlan: boolean;
  hasUnnamedPlayground: boolean;
}

export type PetitionReason =
  | "pedestrian_crossing"
  | "kindergarten"
  | "daycare"
  | "playground"
  | "school_way"
  | "general_school"
  | "special_school"
  | "nursing_home"
  | "disability_facility"
  | "hospital"
  | "gap_closure"
  | "section_extension";

interface AdminUnit {
  id: string;
  name: string;
  email: string;
}

// store defintion
interface Store {
  // current coordinate for coordinate based requests
  queryCoord: LatLng | null;
  setQueryCoord(queryCoord: LatLng): void;

  // main streets near query coordinate
  mainStreetsAtCoord: NamedObjectWithPosition[] | null;
  streetQueryStatus: "idle" | "loading" | "success" | "error";
  selectedStreet: string;
  setSelectedStreet: (street: string) => void;
  petitionReasons: PetitionReason[];
  setPetitionReasons: (reasons: PetitionReason[]) => void;
  schoolName: string;
  setSchoolName: (name: string) => void;
  facilityName: string;
  setFacilityName: (name: string) => void;

  // overpass api query result for schools near query coordinate
  queryResult: QueryResult | null;
  fetchQuery(): Promise<void>;

  // schools in current map viewport
  viewportSchools: SchoolPoint[];
  queryViewportSchools(bounds: LatLngBounds, boundsSize: number): void;

  // selected school marker
  selectedSchool: SchoolPoint | null;
  setSelectedSchool: (school: SchoolPoint | null) => void;

  // selected and nearby named facilities
  nearbyFacilities: NamedObjectWithPosition[];
  selectedFacility: NamedObjectWithPosition | null;
  setSelectedFacility: (facility: NamedObjectWithPosition | null) => void;

  // current admin unit (based on selected school for now)
  adminUnit: AdminUnit | null;
  setAdminUnit(am: AdminUnit | null): void;

  // petition checklist
  petitionChecklist: PetitionChecklist;
  setPetitionChecklist: (checklist: PetitionChecklist) => void;
}

// store implementation
export const useStore = create<Store>()(
  subscribeWithSelector((set, get) => ({
    queryCoord: null,
    setQueryCoord: (queryCoord) => {
      set((state) => ({
        ...state,
        queryCoord,
        selectedStreet: "",
        petitionReasons: [],
        selectedSchool: null,
        selectedFacility: null,
        schoolName: "",
        facilityName: "",
        nearbyFacilities: [],
        adminUnit: null,
        mainStreetsAtCoord: null,
        petitionChecklist: {
          hasExitToStreet: false,
          isTempo50: false,
          schoolWayInPlan: false,
          hasUnnamedPlayground: false,
        },
      }));
    },
    petitionChecklist: {
      hasExitToStreet: false,
      isTempo50: false,
      schoolWayInPlan: false,
      hasUnnamedPlayground: false,
    },
    setPetitionChecklist: (petitionChecklist) => {
      set((state) => ({
        ...state,
        petitionChecklist: petitionChecklist.isTempo50
          ? petitionChecklist
          : {
              ...petitionChecklist,
              hasExitToStreet: false,
              schoolWayInPlan: false,
              hasUnnamedPlayground: false,
            },
        petitionReasons: petitionChecklist.isTempo50
          ? state.petitionReasons
          : [],
        selectedSchool: petitionChecklist.isTempo50
          ? state.selectedSchool
          : null,
        selectedFacility: petitionChecklist.isTempo50
          ? state.selectedFacility
          : null,
        schoolName: petitionChecklist.isTempo50 ? state.schoolName : "",
        facilityName: petitionChecklist.isTempo50 ? state.facilityName : "",
        nearbyFacilities: petitionChecklist.isTempo50
          ? state.nearbyFacilities
          : [],
      }));
    },
    mainStreetsAtCoord: null,
    streetQueryStatus: "idle",
    selectedStreet: "",
    setSelectedStreet: (selectedStreet) => {
      set((state) => ({ ...state, selectedStreet }));
    },
    petitionReasons: [],
    setPetitionReasons: (petitionReasons) => {
      set((state) => ({
        ...state,
        petitionReasons,
        selectedSchool: null,
        selectedFacility: null,
        schoolName: "",
        facilityName: "",
        petitionChecklist: {
          ...state.petitionChecklist,
          hasExitToStreet: false,
          schoolWayInPlan: false,
          hasUnnamedPlayground: false,
        },
        nearbyFacilities: [],
      }));

      const { queryCoord } = get();
      if (!queryCoord || petitionReasons.length === 0) {
        return;
      }

      void Promise.all(
        petitionReasons
          .filter(
            (reason) =>
              reason !== "general_school" &&
              reason !== "special_school" &&
              reason !== "school_way" &&
              reason !== "gap_closure" &&
              reason !== "section_extension",
          )
          .map((reason) => runFacilityQuery(queryCoord, 250, reason)),
      )
        .then((results) => {
          const facilities = results
            .flat()
            .filter(
              (facility, index, all) =>
                all.findIndex(
                  (candidate) =>
                    candidate.name === facility.name &&
                    candidate.position.lat === facility.position.lat &&
                    candidate.position.lng === facility.position.lng,
                ) === index,
            );
          set((state) =>
            state.queryCoord?.lat === queryCoord.lat &&
            state.queryCoord?.lng === queryCoord.lng
              ? { ...state, nearbyFacilities: facilities }
              : state,
          );
        })
        .catch((error) => {
          console.error("Einrichtungssuche fehlgeschlagen", error);
        });
    },
    queryResult: null,
    selectedSchool: null,
    setSelectedSchool: (selectedSchool) => {
      set((state) => ({
        ...state,
        selectedSchool,
        schoolName: selectedSchool ? "" : state.schoolName,
      }));
    },
    schoolName: "",
    setSchoolName: (schoolName) => {
      set((state) => ({ ...state, schoolName }));
    },
    nearbyFacilities: [],
    selectedFacility: null,
    setSelectedFacility: (selectedFacility) => {
      set((state) => ({
        ...state,
        selectedFacility,
        facilityName: selectedFacility ? "" : state.facilityName,
      }));
    },
    facilityName: "",
    setFacilityName: (facilityName) => {
      set((state) => ({ ...state, facilityName }));
    },
    viewportSchools: [],
    queryViewportSchools: (bounds, boundsSize) => {
      // limit the amount of visible markers to not overload the map
      const schoolsInViewport =
        boundsSize < 40_000 ? schoolsIndex.queryBounds(bounds) : [];

      set((state) => ({ ...state, viewportSchools: schoolsInViewport }));
    },
    fetchQuery: async () => {
      const { queryCoord } = get();

      if (!queryCoord) {
        set((state) => ({
          ...state,
          mainStreetsAtCoord: null,
          streetQueryStatus: "idle",
          adminUnit: null,
        }));

        return;
      }

      set((state) => ({
        ...state,
        streetQueryStatus: "loading",
      }));

      try {
        const [streetsResult, adminResult] = await Promise.allSettled([
          runMainStreetQuery(queryCoord),
          runAdminUnitQuery(queryCoord),
        ]);

        if (
          get().queryCoord?.lat !== queryCoord.lat ||
          get().queryCoord?.lng !== queryCoord.lng
        ) {
          return;
        }

        const mainStreetsAtCoord =
          streetsResult.status === "fulfilled" ? streetsResult.value : null;
        const adminUnitResult =
          adminResult.status === "fulfilled" ? adminResult.value : null;
        let adminUnit: AdminUnit | null = null;

        if (adminUnitResult) {
          const municipalityKey =
            adminUnitResult.amtlicher_schluessel &&
            adminUnitResult.amtlicher_schluessel !== "undefined"
              ? adminUnitResult.amtlicher_schluessel
              : null;

          const normalize = (value: string) =>
            value
              .toLowerCase()
              .replace(/^stadt\s+/, "")
              .replace(/^gemeinde\s+/, "")
              .replace(/[^a-z0-9äöüß]/gi, "");

          const adminUnitData =
            (municipalityKey
              ? adminUnits.find(
                  (unit) =>
                    unit.SCHLNR === municipalityKey ||
                    unit.SCHLNR.endsWith(municipalityKey),
                )
              : undefined) ??
            adminUnits.find((unit) => {
              const resultName =
                adminUnitResult.official_name || adminUnitResult.name;
              const normalizedResult = normalize(resultName);

              return (
                normalize(unit.GEMEINDE) === normalizedResult ||
                normalize(unit.ORT) === normalizedResult
              );
            });

          if (adminUnitData) {
            adminUnit = {
              id: adminUnitData.ID,
              email: adminUnitData.E_MAIL,
              name: adminUnitData.GEMEINDE,
            };
          }
        }

        set((state) => ({
          ...state,
          mainStreetsAtCoord,
          selectedStreet:
            mainStreetsAtCoord?.length === 1
              ? mainStreetsAtCoord[0].name
              : state.selectedStreet,
          streetQueryStatus:
            streetsResult.status === "fulfilled" ? "success" : "error",
          adminUnit,
        }));
      } catch (error) {
        console.error("Straßen- oder Gemeindesuche fehlgeschlagen", error);
        set((state) => ({
          ...state,
          mainStreetsAtCoord: null,
          streetQueryStatus: "error",
          adminUnit: null,
        }));
      }
    },

    adminUnit: null,
    setAdminUnit: (adminUnit: AdminUnit | null) => {
      set((state) => ({ ...state, adminUnit }));
    },
  })),
);

// fetch query if query coord changes
useStore.subscribe(
  (state) => state.queryCoord,
  () => {
    useStore.getState().fetchQuery();
  },
);

// initialize petition checklist
useStore.subscribe(
  (state) => state.selectedSchool,
  () => {
    const { petitionChecklist, setPetitionChecklist } = useStore.getState();

    setPetitionChecklist({
      ...petitionChecklist,
      hasExitToStreet: false,
    });
  },
);
